// Edge Function: emitir-nfce
// Emite NFC-e via Focus NFe a partir de uma venda já registrada.
// - Valida módulo fiscal ativo (caso contrário sai silenciosamente)
// - Valida certificado válido
// - Calcula CFOP dinamicamente (5102 mesma UF, 6102 UF diferente)
// - Insere registro 'processando' antes de chamar a API, atualiza para 'autorizada'/'rejeitada'
// - Resiliente a timeout: deixa em 'processando' e aguarda o webhook resolver

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const FOCUS_NFE_BASE_URL = Deno.env.get("FOCUS_NFE_BASE_URL") ?? "https://api.focusnfe.com.br";
const FOCUS_NFE_API_KEY = Deno.env.get("FOCUS_NFE_API_KEY");

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}

function basicAuth(token: string) {
  return `Basic ${btoa(`${token}:`)}`;
}

interface VendaItemRow {
  id: string;
  quantidade: number;
  preco_unitario: number;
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
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  // Autenticação: usuário logado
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
  const userId = userData.user.id;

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

  // Carrega chave_acesso da nota referenciada (devolução)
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

  // Carrega venda (RLS valida acesso do usuário)
  const { data: venda, error: vendaErr } = await userClient
    .from("vendas")
    .select("id, tenant_id, loja_id, cliente_id, total, subtotal, desconto, created_at, status")
    .eq("id", vendaId)
    .maybeSingle();
  if (vendaErr) return json({ error: "venda_error", message: vendaErr.message }, 500);
  if (!venda) return json({ error: "venda_not_found" }, 404);

  // Configuração fiscal do tenant
  const { data: configFiscal } = await admin
    .from("configuracoes_fiscais")
    .select("*")
    .eq("tenant_id", venda.tenant_id)
    .maybeSingle();

  if (!configFiscal || !configFiscal.ativo) {
    return json({ ok: true, skipped: true, reason: "modulo_fiscal_desativado" });
  }

  // Certificado inválido/vencido → registra rejeitada sem chamar API externa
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
      })
      .select("id")
      .single();
    return json({ ok: false, status: "rejeitada", motivo: "certificado_invalido_ou_vencido", nota_id: notaRej?.id });
  }

  // Itens da venda + produto (com dados fiscais)
  const { data: itens, error: itensErr } = await admin
    .from("itens_venda")
    .select(`
      id, quantidade, preco_unitario, total,
      produto:produto_id (
        id, nome, sku, ncm, csosn, cfop, origem_mercadoria, unidade_medida
      )
    `)
    .eq("venda_id", venda.id);
  if (itensErr) return json({ error: "itens_error", message: itensErr.message }, 500);
  if (!itens || itens.length === 0) return json({ error: "venda_sem_itens" }, 400);

  // Cliente (opcional)
  let clienteUF: string | null = null;
  let cliente: any = null;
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

  // CFOP dinâmico
  const ufEmissor = (configFiscal.uf || "").toUpperCase();
  const ufDestino = (clienteUF || "").toUpperCase();
  const cfopCalculado = ufDestino && ufDestino !== ufEmissor ? "6102" : "5102";

  // CFOP devolução: 1202 (mesma UF) / 2202 (interestadual)
  const cfopFinal = isDevolucao
    ? (ufDestino && ufDestino !== ufEmissor ? "2202" : "1202")
    : cfopCalculado;

  // Contingência offline: só vale para NFC-e (modelo 65), nunca para devolução
  let emitirOffline = isDevolucao === false && configFiscal.contingencia_manual === true;

  // Cria registro 'processando' ANTES da chamada
  const refLocal = `vendy360-${isDevolucao ? "dev-" : ""}${venda.id}-${Date.now()}`;
  const { data: novaNota, error: insErr } = await admin
    .from("notas_fiscais")
    .insert({
      tenant_id: venda.tenant_id,
      venda_id: venda.id,
      tipo: isDevolucao ? "nfe_devolucao" : "nfce",
      status: "processando",
      valor_total: venda.total,
      focus_nfe_ref: refLocal,
      data_emissao: new Date().toISOString(),
      contingencia: emitirOffline,
      forma_emissao: emitirOffline ? "offline" : "normal",
      emitida_offline_em: emitirOffline ? new Date().toISOString() : null,
    })
    .select("id")
    .single();
  if (insErr || !novaNota) return json({ error: "nota_insert_failed", message: insErr?.message }, 500);

  if (!FOCUS_NFE_API_KEY) {
    await admin
      .from("notas_fiscais")
      .update({ status: "rejeitada", motivo_rejeicao: "focus_nfe_api_key_nao_configurada" })
      .eq("id", novaNota.id);
    return json({ ok: false, status: "rejeitada", motivo: "focus_nfe_api_key_nao_configurada", nota_id: novaNota.id });
  }

  // Monta payload Focus NFe
  const itensTyped = itens as unknown as VendaItemRow[];
  const itensPayload = itensTyped.map((it, idx) => {
    const p = it.produto;
    return {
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
      valor_bruto: (Number(it.total) / 100).toFixed(2),
      ncm: p?.ncm || "00000000",
      icms_origem: p?.origem_mercadoria ?? 0,
      icms_situacao_tributaria: p?.csosn || "102",
      pis_situacao_tributaria: "07",
      cofins_situacao_tributaria: "07",
    };
  });

  const payload: any = {
    natureza_operacao: isDevolucao ? "Devolucao de venda" : "Venda ao consumidor",
    data_emissao: new Date().toISOString(),
    tipo_documento: isDevolucao ? 1 : 1,
    finalidade_emissao: isDevolucao ? 4 : 1,
    cnpj_emitente: configFiscal.cnpj,
    presenca_comprador: 1,
    forma_pagamento: 0,
    meio_pagamento: "01",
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

  // Endpoint: NFe modelo 55 p/ devolução, NFC-e p/ venda normal
  const endpoint = isDevolucao ? "nfe" : "nfce";
  const buildUrl = (offline: boolean) => {
    const base = `${FOCUS_NFE_BASE_URL}/v2/${endpoint}?ref=${encodeURIComponent(refLocal)}`;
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
          Authorization: basicAuth(FOCUS_NFE_API_KEY!),
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const text = await resp.text();
      let data: any = {};
      try { data = JSON.parse(text); } catch { data = { raw: text }; }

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
        xml_url: data.caminho_xml_nota_fiscal ? `${FOCUS_NFE_BASE_URL}${data.caminho_xml_nota_fiscal}` : null,
        danfe_url: data.caminho_danfe ? `${FOCUS_NFE_BASE_URL}${data.caminho_danfe}` : null,
      })
      .eq("id", novaNota.id);
  }

  // 1ª tentativa
  let outcome = await tentar(emitirOffline);

  // Fallback offline: apenas NFC-e, apenas se a 1ª não foi offline, apenas em falha de comunicação
  const podeFallback = !isDevolucao && endpoint === "nfce" && !emitirOffline && outcome.kind === "network_error";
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
    return json({ ok: true, status: outcome.status, nota_id: novaNota.id, focus_nfe_ref: refLocal, contingencia: emitirOffline });
  }
  if (outcome.kind === "rejeitada") {
    await admin
      .from("notas_fiscais")
      .update({ status: "rejeitada", motivo_rejeicao: outcome.motivo })
      .eq("id", novaNota.id);
    return json({ ok: false, status: "rejeitada", motivo: outcome.motivo, nota_id: novaNota.id, contingencia: emitirOffline });
  }
  if (outcome.kind === "processando") {
    return json({ ok: true, status: "processando", nota_id: novaNota.id, http_status: outcome.http_status, contingencia: emitirOffline });
  }
  // network_error final: mantém 'processando', webhook resolve
  console.error("[emitir-nfce] erro de rede final:", outcome.message);
  return json({ ok: true, status: "processando", nota_id: novaNota.id, network_error: outcome.message, contingencia: emitirOffline });
});
