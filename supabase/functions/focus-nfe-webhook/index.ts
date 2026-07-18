// Edge Function: focus-nfe-webhook
// Recebe callbacks assíncronos da Focus NFe e atualiza a nota via focus_nfe_ref.
// Endpoint público (verify_jwt=false). Autenticação por header x-webhook-secret
// (OBRIGATÓRIO). URLs de XML/DANFE são montadas no host do ambiente da nota.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const WEBHOOK_SECRET = Deno.env.get("FOCUS_NFE_WEBHOOK_SECRET");

const cors = {
  "Access-Control-Allow-Origin": "null",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-webhook-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const A = enc.encode(a);
  const B = enc.encode(b);
  if (A.byteLength !== B.byteLength) return false;
  let diff = 0;
  for (let i = 0; i < A.byteLength; i++) diff |= A[i] ^ B[i];
  return diff === 0;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}

function baseUrlFor(ambiente?: string) {
  return ambiente === "producao"
    ? (Deno.env.get("FOCUS_NFE_BASE_URL_PRODUCAO") ?? "https://api.focusnfe.com.br")
    : (Deno.env.get("FOCUS_NFE_BASE_URL_HOMOLOGACAO") ?? "https://homologacao.focusnfe.com.br");
}

function abs(path: string | null | undefined, base: string) {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${base}${path}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  // Secret OBRIGATÓRIO
  if (!WEBHOOK_SECRET) {
    console.error("[focus-nfe-webhook] FOCUS_NFE_WEBHOOK_SECRET não configurado");
    return json({ error: "webhook_secret_nao_configurado" }, 500);
  }
  const provided = req.headers.get("x-webhook-secret") ?? "";
  if (!provided || !timingSafeEqualStr(provided, WEBHOOK_SECRET)) {
    return json({ error: "unauthorized" }, 401);
  }

  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }

  const ref: string | undefined = payload?.ref || payload?.referencia;
  if (!ref) return json({ error: "missing_ref" }, 400);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseService = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, supabaseService, { auth: { persistSession: false } });

  const { data: nota, error: findErr } = await admin
    .from("notas_fiscais")
    .select("id, status, ambiente")
    .eq("focus_nfe_ref", ref)
    .maybeSingle();
  if (findErr) return json({ error: "lookup_failed", message: findErr.message }, 500);
  if (!nota) {
    console.warn("[focus-nfe-webhook] nota_nao_encontrada", { ref });
    return json({ ok: true });
  }

  const base = baseUrlFor(nota.ambiente);

  const focusStatus = (payload.status as string | undefined)?.toLowerCase();
  let novoStatus = nota.status;
  let motivoRejeicao: string | null = null;
  if (focusStatus === "autorizado") novoStatus = "autorizada";
  else if (focusStatus === "cancelado") novoStatus = "cancelada";
  else if (
    focusStatus === "erro_autorizacao" ||
    focusStatus === "rejeitado" ||
    focusStatus === "denegado"
  ) {
    novoStatus = "rejeitada";
    motivoRejeicao =
      payload.mensagem_sefaz || payload.mensagem || payload.erro || `focus_status:${focusStatus}`;
  } else if (focusStatus === "processando_autorizacao") {
    novoStatus = "processando";
  }

  const update: Record<string, unknown> = {
    status: novoStatus,
    numero: payload.numero ?? undefined,
    serie: payload.serie ?? undefined,
    chave_acesso: payload.chave_nfe ?? payload.chave_acesso ?? undefined,
    xml_url: abs(payload.caminho_xml_nota_fiscal, base) ?? undefined,
    danfe_url: abs(payload.caminho_danfe, base) ?? undefined,
  };
  if (motivoRejeicao) update.motivo_rejeicao = motivoRejeicao;
  if (novoStatus === "cancelada") update.data_cancelamento = new Date().toISOString();

  for (const k of Object.keys(update)) {
    if (update[k] === undefined) delete update[k];
  }

  const { error: updErr } = await admin.from("notas_fiscais").update(update).eq("id", nota.id);
  if (updErr) return json({ error: "update_failed", message: updErr.message }, 500);

  return json({ ok: true, nota_id: nota.id, status: novoStatus });
});
