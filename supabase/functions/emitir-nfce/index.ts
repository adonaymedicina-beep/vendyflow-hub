// Edge Function: emitir-nfce
// Emite NFC-e via Focus NFe a partir de uma venda já registrada.
// - Ambiente (homologacao/producao) definido por configuracoes_fiscais.ambiente
// - Idempotente: não emite se já existe nota processando/autorizada para a venda
// - Forma de pagamento real (mapeada de pagamentos_venda)
// - Resiliente a timeout: deixa em 'processando' e aguarda o webhook resolver

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { buildCors } from "../_shared/cors.ts";

function basicAuth(token: string) {
  return `Basic ${btoa(`${token}:`)}`;
}

// Resolve base URL + token conforme o ambiente do tenant
function resolveFocus(ambiente?: string) {
  const isProd = ambiente === "producao";
  const baseUrl = isProd
    ? (Deno.env.get("FOCUS_NFE_BASE_URL_PRODUCAO") ?? "https://api.focusnfe.com.br")
    : (Deno.env.get("FOCUS_NFE_BASE_URL_HOMOLOGACAO") ?? "https://homologacao.focusnfe.com.br");
  const apiKey = isProd
    ? (Deno.env.get("FOCUS_NFE_API_KEY_PRODUCAO") ?? Deno.env.get("FOCUS_NFE_API_KEY"))
    : (Deno.env.get("FOCUS_NFE_API_KEY_HOMOLOGACAO") ?? Deno.env.get("FOCUS_NFE_API_KEY"));
  return { baseUrl, apiKey };
}

// Mapa forma de pagamento interna -> código SEFAZ (tPag)
const MEIO_SEFAZ: Record<string, string> = {
  dinheiro: "01",
  cheque: "02",
  credito: "03",
  cartao_credito: "03",
  debito: "04",
  cartao_debito: "04",
  credito_loja: "05",
  crediario: "05",
  vale: "10",
  pix: "17",
  boleto: "15",
};

interface VendaItemRow {
  id: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number | null;
  desconto: number | null;
  total: number;
  produto: {
    id: string;
    nome: string;
    sku: string | null;
    ncm: string | null;
    csosn: string | null;
    cfop: string | null;
    origem_mercadoria: number | null;
    unidade_medida: string | null;
  } | null;
}

Deno.serve(async (req) => {
  const cors = buildCors(req);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", ...cors },
    });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace("Bearer ", "");
  if (!token) return json({ error: "unauthorized" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabaseService = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const userClient = createClient(supabaseUrl, supabaseAnon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
  const admin = createClient(supabaseUrl, supabaseService, { auth: { persistSession: false } });

  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) return json({ error: "unauthorized" }, 401);

  let body: { venda_id?: string; tipo?: "nfce" | "nfe_devolucao"; nota_referenciada_id?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  const vendaId = body.venda_id;
  if (!vendaId) return json({ error: "missing_venda_id" }, 400);
  const tipoEmissao = body.tipo ?? "nfce";
  const isDevolucao = tipoEmissao === "nfe_devolucao";

  let chaveReferenciada: string | null = null;
  if (isDevolucao && body.nota_referenciada_id) {
    const { data: notaRef } = await admin
      .from("notas_fiscais")
      .select("chave_acesso")
      .eq("id", body.nota_referenciada_id)
      .maybeSingle();
    chaveReferenciada = notaRef?.chave_acesso ?? null;
    if (!chaveReferenciada) return json({ error: "nota_referenciada_sem_chave" }, 400);
  }

  const { data: venda, error: vendaErr } = await userClient
    .from("vendas")
    .select("id, tenant_id, loja_id, cliente_id, total, subtotal, desconto, created_at, status")
    .eq("id", vendaId)
    .maybeSingle();
  if (vendaErr) return json({ error: "venda_error", message: vendaErr.message }, 500);
  if (!venda) return json({ error: "venda_not_found" }, 404);

  const { data: configFiscal } = await admin
    .from("configuracoes_fiscais")
    .select("*")
    .eq("tenant_id", venda.tenant_id)
    .maybeSingle();

  if (!configFiscal || !configFiscal.ativo) {
    return json({ ok: true, skipped: true, reason: "modulo_fiscal_desativado" });
  }

  const ambiente = configFiscal.ambiente ?? "homologacao";
  const { baseUrl: FOCUS_BASE, apiKey: FOCUS_KEY } = resolveFocus(ambiente);

  const tipoNota = isDevolucao ? "nfe_devolucao" : "nfce";

  // IDEMPOTÊNCIA: se já existe nota processando/autorizada para essa venda+tipo, não reemite
  const { data: notaExistente } = await admin
    .from("notas_fiscais")
    .select("id, status")
    .eq("venda_id", venda.id)
    .eq("tipo", tipoNota)
    .in("status", ["processando", "autorizada"])
    .maybeSingle();
  if (notaExistente) {
    return json({
      ok: true,
      skipped: true,
      reason: "nota_ja_existe",
      status: notaExistente.status,
      nota_id: notaExistente.id,
    });
  }

  if (configFiscal.certificado_status !== "valido") {
    const { data: notaRej } = await admin
      .from("notas_fiscais")
      .insert({
        tenant_id: venda.tenant_id,
        venda_id: venda.id,
        tipo: "nfce",
        status: "rejeitada",
        motivo_rejeicao: "certificado_invalido_ou_vencido",
        valor_total: venda.total,
        ambiente,
      })
      .select("id")
      .single();
    return json({
      ok: false,
      status: "rejeitada",
      motivo: "certificado_invalido_ou_vencido",
      nota_id: notaRej?.id,
    });
  }

  const { data: itens, error: itensErr } = await admin
    .from("itens_venda")
    .select(
      `
      id, quantidade, preco_unitario, subtotal, desconto, total,
      produto:produto_id (
        id, nome, sku, ncm, csosn, cfop, origem_mercadoria, unidade_medida
      )
    `,
    )
    .eq("venda_id", venda.id);
  if (itensErr) return json({ error: "itens_error", message: itensErr.message }, 500);
  if (!itens || itens.length === 0) return json({ error: "venda_sem_itens" }, 400);

  // Pagamentos reais da venda
  const { data: pagamentos } = await admin
    .from("pagamentos_venda")
    .select("forma_pagamento, valor, parcelas")
    .eq("venda_id", venda.id);

  const formasPagamento =
    pagamentos && pagamentos.length > 0
      ? pagamentos.map((p: any) => ({
          forma_pagamento: MEIO_SEFAZ[p.forma_pagamento] ?? "99",
          valor_pagamento: (Number(p.valor) / 100).toFixed(2),
        }))
      : [{ forma_pagamento: "01", valor_pagamento: (Number(venda.total) / 100).toFixed(2) }];

  // Indicador à vista (0) / a prazo (1)
  const aPrazo = (pagamentos || []).some(
    (p: any) =>
      ["credito_loja", "crediario", "boleto"].includes(p.forma_pagamento) || (p.parcelas || 1) > 1,
  )
    ? 1
    : 0;

  let cliente: any = null;
  let clienteUF: string | null = null;
  if (venda.cliente_id) {
    const { data: cli } = await admin
      .from("clientes")
      .select("id, nome, documento, email, endereco")
      .eq("id", venda.cliente_id)
      .maybeSingle();
    cliente = cli;
    const end = (cli?.endereco as any) || {};
    clienteUF = end.uf || end.estado || null;
  }

  const ufEmissor = (configFiscal.uf || "").toUpperCase();
  const ufDestino = (clienteUF || "").toUpperCase();
  const cfopCalculado = ufDestino && ufDestino !== ufEmissor ? "6102" : "5102";
  const cfopFinal = isDevolucao
    ? ufDestino && ufDestino !== ufEmissor
      ? "2202"
      : "1202"
    : cfopCalculado;

  let emitirOffline = isDevolucao === false && configFiscal.contingencia_manual === true;

  const refLocal = `vendy360-${isDevolucao ? "dev-" : ""}${venda.id}-${Date.now()}`;
  const { data: novaNota, error: insErr } = await admin
    .from("notas_fiscais")
    .insert({
      tenant_id: venda.tenant_id,
      venda_id: venda.id,
      tipo: tipoNota,
      status: "processando",
      valor_total: venda.total,
      focus_nfe_ref: refLocal,
      data_emissao: new Date().toISOString(),
      contingencia: emitirOffline,
      forma_emissao: emitirOffline ? "offline" : "normal",
      emitida_offline_em: emitirOffline ? new Date().toISOString() : null,
      ambiente,
    })
    .select("id")
    .single();
  if (insErr || !novaNota)
    return json({ error: "nota_insert_failed", message: insErr?.message }, 500);

  if (!FOCUS_KEY) {
    await admin
      .from("notas_fiscais")
      .update({ status: "rejeitada", motivo_rejeicao: "focus_nfe_api_key_nao_configurada" })
      .eq("id", novaNota.id);
    return json({
      ok: false,
      status: "rejeitada",
      motivo: "focus_nfe_api_key_nao_configurada",
      nota_id: novaNota.id,
    });
  }

  const itensTyped = itens as unknown as VendaItemRow[];

  // Rateio de desconto: garante Σ(valor_bruto - valor_desconto) == venda.total (== valor_pagamento).
  // - valor_bruto por item = subtotal (qtd*preco), sem desconto de item nem de venda
  // - desconto próprio do item = bruto_item - total_item (já registrado em itens_venda)
  // - desconto de venda a distribuir = Σ(total_item) - venda.total (ou venda.desconto se coerente)
  // - rateio proporcional ao total_item; sobra de arredondamento vai no último item
  const brutoCentsArr = itensTyped.map((it) => {
    const sub = Number(it.subtotal);
    if (Number.isFinite(sub) && sub > 0) return Math.round(sub);
    return Math.round(Number(it.quantidade) * Number(it.preco_unitario));
  });
  const totalCentsArr = itensTyped.map((it) => Math.round(Number(it.total)));
  const proprioDescCentsArr = brutoCentsArr.map((b, i) => Math.max(0, b - totalCentsArr[i]));
  const somaTotalItens = totalCentsArr.reduce((a, b) => a + b, 0);
  const vendaTotalCents = Math.round(Number(venda.total));
  const vendaLevelDescCents = Math.max(0, somaTotalItens - vendaTotalCents);

  const vendaShareCentsArr: number[] = new Array(itensTyped.length).fill(0);
  if (vendaLevelDescCents > 0 && somaTotalItens > 0) {
    let acumulado = 0;
    for (let i = 0; i < itensTyped.length - 1; i++) {
      const share = Math.floor((totalCentsArr[i] * vendaLevelDescCents) / somaTotalItens);
      vendaShareCentsArr[i] = share;
      acumulado += share;
    }
    // sobra de arredondamento no último item
    vendaShareCentsArr[itensTyped.length - 1] = vendaLevelDescCents - acumulado;
  }

  const descontoCentsArr = proprioDescCentsArr.map((d, i) => d + vendaShareCentsArr[i]);

  // Reconciliação final: força Σ(bruto - desconto) == vendaTotalCents ajustando o último item
  const somaLiquida = brutoCentsArr.reduce((a, b, i) => a + (b - descontoCentsArr[i]), 0);
  const diff = somaLiquida - vendaTotalCents;
  if (diff !== 0 && itensTyped.length > 0) {
    // se sobra positiva (líquido > total), aumenta desconto do último item; e vice-versa
    const lastIdx = itensTyped.length - 1;
    const novo = descontoCentsArr[lastIdx] + diff;
    // evita desconto negativo ou maior que o bruto
    descontoCentsArr[lastIdx] = Math.max(0, Math.min(novo, brutoCentsArr[lastIdx]));
  }

  const toReais = (cents: number) => (cents / 100).toFixed(2);

  const itensPayload = itensTyped.map((it, idx) => {
    const p = it.produto;
    const brutoCents = brutoCentsArr[idx];
    const descCents = descontoCentsArr[idx];
    const item: Record<string, unknown> = {
      numero_item: idx + 1,
      codigo_produto: p?.sku || p?.id || `ITEM-${idx + 1}`,
      descricao: p?.nome || "Produto",
      cfop: cfopFinal,
      unidade_comercial: p?.unidade_medida || "UN",
      quantidade_comercial: it.quantidade,
      valor_unitario_comercial: (Number(it.preco_unitario) / 100).toFixed(2),
      valor_unitario_tributavel: (Number(it.preco_unitario) / 100).toFixed(2),
      unidade_tributavel: p?.unidade_medida || "UN",
      quantidade_tributavel: it.quantidade,
      valor_bruto: toReais(brutoCents),
      ncm: p?.ncm || "00000000",
      icms_origem: p?.origem_mercadoria ?? 0,
      icms_situacao_tributaria: p?.csosn || "102",
      pis_situacao_tributaria: "07",
      cofins_situacao_tributaria: "07",
    };
    if (descCents > 0) {
      item.valor_desconto = toReais(descCents);
    }
    return item;
  });

  const payload: any = {
    natureza_operacao: isDevolucao ? "Devolucao de venda" : "Venda ao consumidor",
    data_emissao: new Date().toISOString(),
    tipo_documento: 1,
    finalidade_emissao: isDevolucao ? 4 : 1,
    cnpj_emitente: configFiscal.cnpj,
    presenca_comprador: 1,
    forma_pagamento: aPrazo, // 0 = à vista, 1 = a prazo
    formas_pagamento: formasPagamento,
    valor_pagamento: (Number(venda.total) / 100).toFixed(2),
    items: itensPayload,
  };

  if (cliente?.documento) {
    payload.cpf_destinatario = cliente.documento.replace(/\D/g, "");
    payload.nome_destinatario = cliente.nome;
  }

  if (isDevolucao && chaveReferenciada) {
    payload.notas_referenciadas = [{ chave_nfe: chaveReferenciada }];
  }

  const endpoint = isDevolucao ? "nfe" : "nfce";
  const buildUrl = (offline: boolean) => {
    const base = `${FOCUS_BASE}/v2/${endpoint}?ref=${encodeURIComponent(refLocal)}`;
    return offline && endpoint === "nfce" ? `${base}&forma_emissao=offline` : base;
  };

  const RETRY_HTTP = new Set([408, 429, 500, 502, 503, 504]);

  type Outcome =
    | { kind: "success"; status: string; data: any }
    | { kind: "rejeitada"; motivo: string }
    | { kind: "processando"; http_status: number }
    | { kind: "network_error"; message: string };

  async function tentar(offline: boolean): Promise<Outcome> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20_000);
    try {
      const resp = await fetch(buildUrl(offline), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: basicAuth(FOCUS_KEY!),
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const text = await resp.text();
      let data: any = {};
      try {
        data = JSON.parse(text);
      } catch {
        data = { raw: text };
      }

      if (resp.status === 200 || resp.status === 201) {
        const status = data.status === "autorizado" ? "autorizada" : "processando";
        return { kind: "success", status, data };
      }
      if (resp.status === 400 || resp.status === 422) {
        return { kind: "rejeitada", motivo: data.mensagem || data.erro || `http_${resp.status}` };
      }
      if (RETRY_HTTP.has(resp.status)) {
        return { kind: "network_error", message: `http_${resp.status}` };
      }
      return { kind: "processando", http_status: resp.status };
    } catch (err: any) {
      clearTimeout(timeoutId);
      return { kind: "network_error", message: err?.message ?? "unknown" };
    }
  }

  async function aplicarSucesso(data: any, status: string) {
    await admin
      .from("notas_fiscais")
      .update({
        status,
        numero: data.numero ?? null,
        serie: data.serie ?? null,
        chave_acesso: data.chave_nfe ?? data.chave_acesso ?? null,
        xml_url: data.caminho_xml_nota_fiscal
          ? `${FOCUS_BASE}${data.caminho_xml_nota_fiscal}`
          : null,
        danfe_url: data.caminho_danfe ? `${FOCUS_BASE}${data.caminho_danfe}` : null,
      })
      .eq("id", novaNota.id);
  }

  let outcome = await tentar(emitirOffline);

  const podeFallback =
    !isDevolucao && endpoint === "nfce" && !emitirOffline && outcome.kind === "network_error";
  if (podeFallback) {
    console.warn("[emitir-nfce] fallback para contingência offline:", (outcome as any).message);
    emitirOffline = true;
    await admin
      .from("notas_fiscais")
      .update({
        contingencia: true,
        forma_emissao: "offline",
        emitida_offline_em: new Date().toISOString(),
      })
      .eq("id", novaNota.id);
    outcome = await tentar(true);
  }

  if (outcome.kind === "success") {
    await aplicarSucesso(outcome.data, outcome.status);
    return json({
      ok: true,
      status: outcome.status,
      nota_id: novaNota.id,
      focus_nfe_ref: refLocal,
      contingencia: emitirOffline,
    });
  }
  if (outcome.kind === "rejeitada") {
    await admin
      .from("notas_fiscais")
      .update({ status: "rejeitada", motivo_rejeicao: outcome.motivo })
      .eq("id", novaNota.id);
    return json({
      ok: false,
      status: "rejeitada",
      motivo: outcome.motivo,
      nota_id: novaNota.id,
      contingencia: emitirOffline,
    });
  }
  if (outcome.kind === "processando") {
    return json({
      ok: true,
      status: "processando",
      nota_id: novaNota.id,
      http_status: outcome.http_status,
      contingencia: emitirOffline,
    });
  }
  console.error("[emitir-nfce] erro de rede final:", outcome.message);
  return json({
    ok: true,
    status: "processando",
    nota_id: novaNota.id,
    network_error: outcome.message,
    contingencia: emitirOffline,
  });
});
