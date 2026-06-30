// Edge Function: focus-nfe-webhook
// Recebe callbacks assíncronos da Focus NFe e atualiza a nota correspondente
// via focus_nfe_ref. Endpoint público (verify_jwt=false), validação por:
//  - corpo precisa conter ref que case com uma nota existente
//  - (opcional) cabeçalho X-Webhook-Secret comparado com FOCUS_NFE_WEBHOOK_SECRET

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const FOCUS_NFE_BASE_URL = Deno.env.get("FOCUS_NFE_BASE_URL") ?? "https://api.focusnfe.com.br";
const WEBHOOK_SECRET = Deno.env.get("FOCUS_NFE_WEBHOOK_SECRET");

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}

function abs(path?: string | null) {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${FOCUS_NFE_BASE_URL}${path}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  // Validação opcional por secret no header
  if (WEBHOOK_SECRET) {
    const provided = req.headers.get("x-webhook-secret") ?? "";
    if (provided !== WEBHOOK_SECRET) return json({ error: "invalid_secret" }, 401);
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
    .select("id, status")
    .eq("focus_nfe_ref", ref)
    .maybeSingle();
  if (findErr) return json({ error: "lookup_failed", message: findErr.message }, 500);
  if (!nota) return json({ error: "nota_nao_encontrada", ref }, 404);

  // Mapeia status da Focus NFe → status interno
  const focusStatus = (payload.status as string | undefined)?.toLowerCase();
  let novoStatus = nota.status;
  let motivoRejeicao: string | null = null;
  if (focusStatus === "autorizado") novoStatus = "autorizada";
  else if (focusStatus === "cancelado") novoStatus = "cancelada";
  else if (focusStatus === "erro_autorizacao" || focusStatus === "rejeitado" || focusStatus === "denegado") {
    novoStatus = "rejeitada";
    motivoRejeicao = payload.mensagem_sefaz || payload.mensagem || payload.erro || `focus_status:${focusStatus}`;
  } else if (focusStatus === "processando_autorizacao") {
    novoStatus = "processando";
  }

  const update: Record<string, unknown> = {
    status: novoStatus,
    numero: payload.numero ?? undefined,
    serie: payload.serie ?? undefined,
    chave_acesso: payload.chave_nfe ?? payload.chave_acesso ?? undefined,
    xml_url: abs(payload.caminho_xml_nota_fiscal) ?? undefined,
    danfe_url: abs(payload.caminho_danfe) ?? undefined,
  };
  if (motivoRejeicao) update.motivo_rejeicao = motivoRejeicao;
  if (novoStatus === "cancelada") update.data_cancelamento = new Date().toISOString();

  // Remove campos undefined para não sobrescrever com null
  for (const k of Object.keys(update)) {
    if (update[k] === undefined) delete update[k];
  }

  const { error: updErr } = await admin.from("notas_fiscais").update(update).eq("id", nota.id);
  if (updErr) return json({ error: "update_failed", message: updErr.message }, 500);

  return json({ ok: true, nota_id: nota.id, status: novoStatus });
});
