/**
 * VENDY360 — Utilitários de exportação do Portal do Contador
 * Arquivo: src/lib/contador-exports.ts
 *
 * Gera arquivos reais (CSV/XML) a partir de dados do tenant.
 * Todas as consultas usam o cliente do navegador e ficam sujeitas à RLS
 * (isolamento_tenant / my_tenant_id). Também filtramos explicitamente por
 * tenant_id como defesa em profundidade.
 *
 * Downloads privados de arquivos armazenados em Supabase Storage usam
 * `createSignedUrl` para gerar links temporários (5 min).
 */

import { supabase } from "@/integrations/supabase/client";

const MESES_LONGO = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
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

function downloadBlob(content: BlobPart, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Exporta manifesto CSV com todas as NFes autorizadas do tenant.
 * Inclui a URL do XML (armazenada em `notas_fiscais.xml_url`) para que
 * o contador baixe cada arquivo individualmente.
 */
export async function exportarXmlNotasFiscais(opts: {
  tenantId: string;
  ano?: number;
}): Promise<{ total: number }> {
  const { tenantId, ano } = opts;
  if (!tenantId) throw new Error("Tenant não identificado");

  let q = supabase
    .from("notas_fiscais")
    .select("numero, serie, chave_acesso, tipo, status, valor_total, data_emissao, ambiente, xml_url, danfe_url")
    .eq("tenant_id", tenantId)
    .eq("status", "autorizada")
    .order("data_emissao", { ascending: true });

  if (ano) {
    const inicio = new Date(ano, 0, 1).toISOString();
    const fim = new Date(ano + 1, 0, 1).toISOString();
    q = q.gte("data_emissao", inicio).lt("data_emissao", fim);
  }

  const { data, error } = await q;
  if (error) throw error;

  const rows = data ?? [];
  if (rows.length === 0) {
    throw new Error("Nenhuma nota fiscal autorizada encontrada no período");
  }

  const header = [
    "numero", "serie", "chave_acesso", "tipo", "status",
    "valor_total", "data_emissao", "ambiente", "xml_url", "danfe_url",
  ];
  const csv = toCsv([
    header,
    ...rows.map((r) => [
      r.numero, r.serie, r.chave_acesso, r.tipo, r.status,
      r.valor_total, r.data_emissao, r.ambiente, r.xml_url, r.danfe_url,
    ]),
  ]);

  const stamp = ano ?? new Date().getFullYear();
  downloadBlob("\ufeff" + csv, `nfe-${stamp}.csv`, "text/csv;charset=utf-8");
  return { total: rows.length };
}

/**
 * Relatório anual consolidado (CSV) com vendas, impostos estimados
 * e despesas (lancamentos_financeiros do tipo `saida`) por mês.
 */
export async function exportarRelatorioAnual(opts: {
  tenantId: string;
  ano?: number;
}): Promise<{ ano: number }> {
  const { tenantId } = opts;
  const ano = opts.ano ?? new Date().getFullYear();
  if (!tenantId) throw new Error("Tenant não identificado");

  const inicio = new Date(ano, 0, 1).toISOString();
  const fim = new Date(ano + 1, 0, 1).toISOString();

  const [vendasRes, despesasRes, vencimentosRes] = await Promise.all([
    supabase
      .from("vendas")
      .select("total, created_at, status")
      .eq("tenant_id", tenantId)
      .in("status", ["finalizada", "concluida", "paga"])
      .gte("created_at", inicio)
      .lt("created_at", fim),
    supabase
      .from("lancamentos_financeiros")
      .select("valor, data_vencimento, tipo")
      .eq("tenant_id", tenantId)
      .eq("tipo", "despesa")
      .gte("data_vencimento", inicio.slice(0, 10))
      .lt("data_vencimento", fim.slice(0, 10)),
    supabase
      .from("impostos_vencimentos")
      .select("valor, data_vencimento, status")
      .eq("tenant_id", tenantId)
      .gte("data_vencimento", inicio.slice(0, 10))
      .lt("data_vencimento", fim.slice(0, 10)),
  ]);

  if (vendasRes.error) throw vendasRes.error;
  // despesas e vencimentos são opcionais: se falharem, seguimos com zero
  const vendas = vendasRes.data ?? [];
  const despesas = despesasRes.error ? [] : despesasRes.data ?? [];
  const impostos = vencimentosRes.error ? [] : vencimentosRes.data ?? [];

  const meses = Array.from({ length: 12 }, () => ({
    faturamento: 0, impostosEstimados: 0, impostosLancados: 0, despesas: 0,
  }));

  for (const v of vendas) {
    const d = new Date(v.created_at);
    if (d.getFullYear() !== ano) continue;
    const cents = Number(v.total ?? 0);
    meses[d.getMonth()].faturamento += cents / 100;
  }
  for (const d of despesas) {
    if (!d.data_vencimento) continue;
    const dt = new Date(d.data_vencimento);
    if (dt.getFullYear() !== ano) continue;
    meses[dt.getMonth()].despesas += Number(d.valor ?? 0) / 100;
  }
  for (const i of impostos) {
    const dt = new Date(i.data_vencimento);
    if (dt.getFullYear() !== ano) continue;
    meses[dt.getMonth()].impostosLancados += Number(i.valor ?? 0);
  }
  meses.forEach((m) => {
    m.impostosEstimados = Number((m.faturamento * 0.062).toFixed(2));
  });

  const totalFat = meses.reduce((s, m) => s + m.faturamento, 0);
  const totalDesp = meses.reduce((s, m) => s + m.despesas, 0);
  const totalImpEst = meses.reduce((s, m) => s + m.impostosEstimados, 0);
  const totalImpLanc = meses.reduce((s, m) => s + m.impostosLancados, 0);
  const margemLiq = totalFat > 0
    ? ((totalFat - totalImpEst - totalDesp) / totalFat) * 100
    : 0;

  const rows: (string | number)[][] = [
    [`Relatório anual — ${ano}`],
    [`Gerado em`, new Date().toISOString()],
    [],
    ["Mês", "Faturamento (R$)", "Impostos estimados (R$)", "Impostos lançados (R$)", "Despesas (R$)"],
    ...meses.map((m, i) => [
      MESES_LONGO[i],
      m.faturamento.toFixed(2),
      m.impostosEstimados.toFixed(2),
      m.impostosLancados.toFixed(2),
      m.despesas.toFixed(2),
    ]),
    [],
    ["TOTAL", totalFat.toFixed(2), totalImpEst.toFixed(2), totalImpLanc.toFixed(2), totalDesp.toFixed(2)],
    [],
    ["Indicadores"],
    ["Carga tributária estimada (%)", totalFat > 0 ? ((totalImpEst / totalFat) * 100).toFixed(2) : "0.00"],
    ["Margem líquida estimada (%)", margemLiq.toFixed(2)],
    ["Vendas contadas", vendas.length],
  ];

  downloadBlob("\ufeff" + toCsv(rows), `relatorio-anual-${ano}.csv`, "text/csv;charset=utf-8");
  return { ano };
}

/**
 * Gera link assinado (5 min) para arquivo privado no Supabase Storage.
 * Retorna null quando não há caminho — o chamador não deve exibir o botão.
 */
export async function gerarLinkArquivo(bucket: string, path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 300);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
