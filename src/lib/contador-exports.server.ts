/**
 * VENDY360 — Server-only helpers para exportações do Portal do Contador.
 *
 * Nunca importar de rotas/componentes: contém `supabaseAdmin` e regras
 * de autorização derivadas do usuário autenticado.
 */

import JSZip from "jszip";
import type { SupabaseClient } from "@supabase/supabase-js";

const MESES_LONGO = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function csvEscape(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (/[",;\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map((r) => r.map(csvEscape).join(";")).join("\n");
}
function safeName(s: string | null | undefined, fallback: string): string {
  const v = (s ?? "")
    .toString()
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return v.length > 0 ? v.slice(0, 80) : fallback;
}
function toBase64(bytes: Uint8Array): string {
  // Buffer disponível no runtime Cloudflare Workers com nodejs_compat.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const B: any = (globalThis as any).Buffer;
  if (B?.from) return B.from(bytes).toString("base64");
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);

  return btoa(bin);
}

/**
 * Resolve o acesso do contador autenticado.
 * A fonte de verdade é `portal_contador_acessos.user_id = userId AND ativo = true`.
 * O tenant é derivado dessa linha — NUNCA aceito do navegador.
 */
export async function resolveContadorAccess(userId: string): Promise<{
  tenantId: string;
  accessId: string;
  contadorEmail: string | null;
  contadorNome: string | null;
}> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("portal_contador_acessos")
    .select("id, tenant_id, email_contador, nome_contador, ativo")
    .eq("user_id", userId)
    .eq("ativo", true)
    .maybeSingle();
  if (error) throw new Error("Falha ao validar acesso do contador");
  if (!data) throw new Error("Acesso do contador não encontrado ou revogado");
  return {
    tenantId: data.tenant_id as string,
    accessId: data.id as string,
    contadorEmail: (data.email_contador as string | null) ?? null,
    contadorNome: (data.nome_contador as string | null) ?? null,
  };
}

async function auditar(params: {
  tenantId: string;
  contadorEmail: string | null;
  action: string;
  ip: string | null;
}) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("contador_access_logs").insert({
      tenant_id: params.tenantId,
      contador_email: params.contadorEmail ?? "",
      action: params.action,
      ip: params.ip,
    });
    // Toca ultimo_acesso
    await supabaseAdmin
      .from("portal_contador_acessos")
      .update({ ultimo_acesso: new Date().toISOString() })
      .eq("tenant_id", params.tenantId)
      .eq("email_contador", params.contadorEmail ?? "");
  } catch (e) {
    // auditoria não deve derrubar a exportação
    console.error("[contador-exports] audit falhou", e);
  }
}

async function baixarXml(supabase: SupabaseClient, xmlUrl: string | null): Promise<string | null> {
  if (!xmlUrl) return null;
  try {
    const m = xmlUrl.match(
      /\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/(.+?)(?:\?.*)?$/,
    );
    if (m) {
      const [, bucket, path] = m;
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 300);
      if (error || !data?.signedUrl) return null;
      const res = await fetch(data.signedUrl);
      if (!res.ok) return null;
      return await res.text();
    }
    if (/^https?:\/\//i.test(xmlUrl)) {
      const res = await fetch(xmlUrl);
      if (!res.ok) return null;
      const txt = await res.text();
      if (!/^\s*<\?xml|<NFe|<nfeProc|<CFe|<procEventoNFe/i.test(txt)) return null;
      return txt;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Gera o ZIP com XMLs autorizados do tenant.
 */
export async function gerarZipXmlNotasFiscais(opts: {
  userId: string;
  contadorEmail: string | null;
  ip: string | null;
  ano?: number;
}): Promise<{
  filename: string;
  contentBase64: string;
  mime: string;
  total: number;
  baixados: number;
  pendentes: number;
}> {
  const { userId, contadorEmail, ip, ano } = opts;
  const { tenantId } = await resolveContadorAccess(userId);

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let q = supabaseAdmin
    .from("notas_fiscais")
    .select(
      "numero, serie, chave_acesso, tipo, status, valor_total, data_emissao, ambiente, xml_url",
    )
    .eq("tenant_id", tenantId)
    .eq("status", "autorizada")
    .order("data_emissao", { ascending: true });
  if (ano) {
    const inicio = new Date(ano, 0, 1).toISOString();
    const fim = new Date(ano + 1, 0, 1).toISOString();
    q = q.gte("data_emissao", inicio).lt("data_emissao", fim);
  }
  const { data, error } = await q;
  if (error) throw new Error("Falha ao consultar notas fiscais");
  const rows = data ?? [];
  if (rows.length === 0) throw new Error("Nenhuma nota fiscal autorizada encontrada no período");

  const zip = new JSZip();
  const pasta = zip.folder("xmls")!;
  const manifesto: (string | number | null | undefined)[][] = [
    [
      "numero",
      "serie",
      "chave_acesso",
      "tipo",
      "status",
      "valor_total",
      "data_emissao",
      "ambiente",
      "arquivo_xml",
    ],
  ];
  const pendentes: (string | number | null | undefined)[][] = [
    ["numero", "serie", "chave_acesso", "tipo", "data_emissao", "motivo"],
  ];

  let baixados = 0;
  const LOTE = 6;
  for (let i = 0; i < rows.length; i += LOTE) {
    const slice = rows.slice(i, i + LOTE);
    const resultados = await Promise.all(
      slice.map(async (r) => ({
        row: r,
        xml: await baixarXml(supabaseAdmin, r.xml_url as string | null),
      })),
    );
    for (const { row, xml } of resultados) {
      const nome = `NFe-${safeName(row.numero as string | null, "sem-numero")}-${safeName(row.chave_acesso as string | null, "sem-chave")}.xml`;
      if (xml) {
        pasta.file(nome, xml);
        manifesto.push([
          row.numero,
          row.serie,
          row.chave_acesso,
          row.tipo,
          row.status,
          row.valor_total,
          row.data_emissao,
          row.ambiente,
          `xmls/${nome}`,
        ]);
        baixados++;
      } else {
        manifesto.push([
          row.numero,
          row.serie,
          row.chave_acesso,
          row.tipo,
          row.status,
          row.valor_total,
          row.data_emissao,
          row.ambiente,
          "PENDENTE",
        ]);
        pendentes.push([
          row.numero,
          row.serie,
          row.chave_acesso,
          row.tipo,
          row.data_emissao,
          row.xml_url ? "XML inacessível (verifique acesso ao provedor)" : "Sem xml_url registrada",
        ]);
      }
    }
  }

  zip.file("manifesto.csv", "\ufeff" + toCsv(manifesto));
  if (pendentes.length > 1) zip.file("pendentes.csv", "\ufeff" + toCsv(pendentes));
  zip.file(
    "LEIA-ME.txt",
    [
      "Exportação de NFes — Portal do Contador",
      `Tenant: ${tenantId}`,
      `Período: ${ano ?? "todos"}`,
      `Total: ${rows.length} | XMLs baixados: ${baixados} | Pendentes: ${rows.length - baixados}`,
      "",
      "Gerado em: " + new Date().toISOString(),
    ].join("\n"),
  );

  const bytes = await zip.generateAsync({ type: "uint8array" });
  const filename = `nfe-${ano ?? new Date().getFullYear()}.zip`;

  await auditar({
    tenantId,
    contadorEmail,
    ip,
    action: `export_xml_nfe:${ano ?? "all"}:${rows.length}/${baixados}`,
  });

  return {
    filename,
    contentBase64: toBase64(bytes),
    mime: "application/zip",
    total: rows.length,
    baixados,
    pendentes: rows.length - baixados,
  };
}

/**
 * Gera CSV do relatório anual consolidado.
 */
export async function gerarRelatorioAnual(opts: {
  userId: string;
  contadorEmail: string | null;
  ip: string | null;
  ano?: number;
}): Promise<{
  filename: string;
  contentBase64: string;
  mime: string;
  ano: number;
}> {
  const { userId, contadorEmail, ip } = opts;
  const ano = opts.ano ?? new Date().getFullYear();
  const { tenantId } = await resolveContadorAccess(userId);

  const inicio = new Date(ano, 0, 1).toISOString();
  const fim = new Date(ano + 1, 0, 1).toISOString();

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [vendasRes, lancRes, vencimentosRes] = await Promise.all([
    supabaseAdmin
      .from("vendas")
      .select("total, created_at, status")
      .eq("tenant_id", tenantId)
      .in("status", ["finalizada", "concluida", "paga"])
      .gte("created_at", inicio)
      .lt("created_at", fim),
    supabaseAdmin
      .from("lancamentos_financeiros")
      .select("valor, data_vencimento, tipo")
      .eq("tenant_id", tenantId)
      .gte("data_vencimento", inicio.slice(0, 10))
      .lt("data_vencimento", fim.slice(0, 10)),
    supabaseAdmin
      .from("impostos_vencimentos")
      .select("valor, data_vencimento, status")
      .eq("tenant_id", tenantId)
      .gte("data_vencimento", inicio.slice(0, 10))
      .lt("data_vencimento", fim.slice(0, 10)),
  ]);
  if (vendasRes.error) throw new Error("Falha ao consultar vendas");

  const vendas = vendasRes.data ?? [];
  const lancamentos = lancRes.error ? [] : (lancRes.data ?? []);
  const impostos = vencimentosRes.error ? [] : (vencimentosRes.data ?? []);

  const meses = Array.from({ length: 12 }, () => ({
    faturamento: 0,
    receitas: 0,
    despesas: 0,
    impostosPagos: 0,
    impostosAPagar: 0,
  }));
  for (const v of vendas) {
    const d = new Date(v.created_at as string);
    if (d.getFullYear() !== ano) continue;
    meses[d.getMonth()].faturamento += Number(v.total ?? 0) / 100;
  }
  for (const l of lancamentos) {
    if (!l.data_vencimento) continue;
    const dt = new Date(l.data_vencimento as string);
    if (dt.getFullYear() !== ano) continue;
    const valor = Number(l.valor ?? 0) / 100;
    if (l.tipo === "despesa") meses[dt.getMonth()].despesas += valor;
    else if (l.tipo === "receita") meses[dt.getMonth()].receitas += valor;
  }
  for (const i of impostos) {
    const dt = new Date(i.data_vencimento as string);
    if (dt.getFullYear() !== ano) continue;
    const valor = Number(i.valor ?? 0);
    if (i.status === "pago") meses[dt.getMonth()].impostosPagos += valor;
    else meses[dt.getMonth()].impostosAPagar += valor;
  }

  const totalFat = meses.reduce((s, m) => s + m.faturamento, 0);
  const totalRec = meses.reduce((s, m) => s + m.receitas, 0);
  const totalDesp = meses.reduce((s, m) => s + m.despesas, 0);
  const totalImpPagos = meses.reduce((s, m) => s + m.impostosPagos, 0);
  const totalImpAPagar = meses.reduce((s, m) => s + m.impostosAPagar, 0);
  // Margem operacional gerencial — NÃO é margem líquida fiscal.
  const margemOperacional =
    totalFat > 0 ? ((totalFat - totalDesp - totalImpPagos) / totalFat) * 100 : 0;

  const rows: (string | number)[][] = [
    [`Relatório anual — ${ano}`],
    [`Gerado em`, new Date().toISOString()],
    [],
    ["AVISO"],
    ["Este relatório é gerencial. Impostos exibidos refletem apenas o que"],
    ["está lançado em impostos_vencimentos. Não constitui apuração fiscal."],
    [],
    [
      "Mês",
      "Faturamento (R$)",
      "Receitas lançadas (R$)",
      "Despesas lançadas (R$)",
      "Impostos pagos (R$)",
      "Impostos a pagar (R$)",
    ],
    ...meses.map((m, i) => [
      MESES_LONGO[i],
      m.faturamento.toFixed(2),
      m.receitas.toFixed(2),
      m.despesas.toFixed(2),
      m.impostosPagos.toFixed(2),
      m.impostosAPagar.toFixed(2),
    ]),
    [],
    [
      "TOTAL",
      totalFat.toFixed(2),
      totalRec.toFixed(2),
      totalDesp.toFixed(2),
      totalImpPagos.toFixed(2),
      totalImpAPagar.toFixed(2),
    ],
    [],
    ["Indicadores gerenciais"],
    ["Margem operacional gerencial (%)", margemOperacional.toFixed(2)],
    ["Vendas contadas", vendas.length],
    [],
    ["Origem dos dados"],
    ["Faturamento", "vendas.total (status finalizada/concluida/paga)"],
    ["Receitas lançadas", "lancamentos_financeiros.tipo='receita'"],
    ["Despesas lançadas", "lancamentos_financeiros.tipo='despesa'"],
    ["Impostos pagos", "impostos_vencimentos.status='pago'"],
    ["Impostos a pagar", "impostos_vencimentos.status IN ('pendente','atrasado')"],
  ];

  const csv = "\ufeff" + toCsv(rows);
  const bytes = new TextEncoder().encode(csv);

  await auditar({
    tenantId,
    contadorEmail,
    ip,
    action: `export_relatorio_anual:${ano}`,
  });

  return {
    filename: `relatorio-anual-${ano}.csv`,
    contentBase64: toBase64(bytes),
    mime: "text/csv;charset=utf-8",
    ano,
  };
}

/**
 * Gera link temporário para arquivo privado no Storage, escopado ao tenant
 * derivado do acesso do contador. Recebe apenas bucket + caminho — jamais
 * um tenant vindo do navegador.
 */
export async function gerarLinkArquivoContador(opts: {
  userId: string;
  contadorEmail: string | null;
  ip: string | null;
  bucket: string;
  path: string;
}): Promise<{ signedUrl: string; expiresIn: number }> {
  const { userId, contadorEmail, ip, bucket, path } = opts;
  if (!bucket || !path) throw new Error("Bucket e caminho são obrigatórios");
  const { tenantId } = await resolveContadorAccess(userId);

  // Defesa: aceita apenas caminhos que começam com o tenant do contador.
  // Convenção adotada nos buckets privados: `{tenant_id}/...`.
  if (!path.startsWith(`${tenantId}/`)) {
    throw new Error("Arquivo fora do escopo do tenant autorizado");
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUrl(path, 300);
  if (error || !data?.signedUrl) throw new Error("Falha ao gerar link temporário");

  await auditar({
    tenantId,
    contadorEmail,
    ip,
    action: `signed_url:${bucket}:${path}`,
  });

  return { signedUrl: data.signedUrl, expiresIn: 300 };
}
