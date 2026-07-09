// Edge Function: cancelar-nfce
// Cancela uma NFC-e/NFe autorizada via Focus NFe.
// Janela SEFAZ: NFC-e (modelo 65) = 30 minutos; NF-e (modelo 55) = 24 horas.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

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

Deno.serve(async (req) => {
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

  let body: { nota_id?: string; justificativa?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  const notaId = body.nota_id;
  if (!notaId) return json({ error: "missing_nota_id" }, 400);

  const { data: nota, error: notaErr } = await userClient
    .from("notas_fiscais")
    .select("id, tenant_id, tipo, status, focus_nfe_ref, chave_acesso, data_emissao, ambiente")
    .eq("id", notaId)
    .single();
  if (notaErr || !nota) return json({ error: "nota_nao_encontrada" }, 404);

  if (nota.status !== "autorizada") {
    return json({ error: "status_invalido", status: nota.status }, 400);
  }

  // Janela de cancelamento por modelo: NFC-e = 30 min; NF-e = 24 h
  const isNfe = nota.tipo === "nfe" || nota.tipo === "nfe_devolucao";
  const limiteMinutos = isNfe ? 24 * 60 : 30;
  const emitidaEm = nota.data_emissao ? new Date(nota.data_emissao).getTime() : 0;
  const minutos = (Date.now() - emitidaEm) / 60000;
  if (minutos > limiteMinutos) {
    return json({
      error: "fora_janela_cancelamento",
      modelo: isNfe ? "nfe_55" : "nfce_65",
      limite_minutos: limiteMinutos,
      minutos_decorridos: Math.round(minutos),
    }, 422);
  }

  const { baseUrl: FOCUS_BASE, apiKey: FOCUS_KEY } = resolveFocus(nota.ambiente);
  if (!FOCUS_KEY) {
    return json({ error: "focus_nfe_api_key_nao_configurada" }, 500);
  }

  const { data: cfg } = await admin
    .from("configuracoes_fiscais")
    .select("ativo")
    .eq("tenant_id", nota.tenant_id)
    .maybeSingle();
  if (!cfg?.ativo) return json({ ok: true, skipped: true, reason: "modulo_fiscal_desativado" });

  const ref = nota.focus_nfe_ref;
  if (!ref) return json({ error: "sem_focus_nfe_ref" }, 400);

  const endpoint = isNfe ? "nfe" : "nfce";
  const url = `${FOCUS_BASE}/v2/${endpoint}/${encodeURIComponent(ref)}`;
  const justificativa = (body.justificativa || "Cancelamento por devolucao/troca solicitada pelo cliente.").padEnd(15, " ").slice(0, 255);

  try {
    const resp = await fetch(url, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: basicAuth(FOCUS_KEY),
      },
      body: JSON.stringify({ justificativa }),
    });
    const text = await resp.text();
    let data: any = {};
    try { data = JSON.parse(text); } catch { data = { raw: text }; }

    if (resp.status === 200 || resp.status === 202 || data.status === "cancelado") {
      await admin
        .from("notas_fiscais")
        .update({ status: "cancelada", data_cancelamento: new Date().toISOString() })
        .eq("id", nota.id);
      return json({ ok: true, status: "cancelada", nota_id: nota.id });
    }

    return json({
      ok: false,
      status: "erro_cancelamento",
      http_status: resp.status,
      motivo: data.mensagem || data.erro || `http_${resp.status}`,
      nota_id: nota.id,
    }, 422);
  } catch (err: any) {
    console.error("[cancelar-nfce] erro:", err?.message || err);
    return json({ ok: false, status: "erro_rede", message: err?.message ?? "unknown" }, 500);
  }
});
