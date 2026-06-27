// Edge Function: admin_end_impersonation
// Encerra sessão de impersonação, calcula duração.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return new Response(JSON.stringify({ error: "Não autorizado" }), { status: 401, headers: corsHeaders });

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: { user }, error: uErr } = await userClient.auth.getUser();
    if (uErr || !user) return new Response(JSON.stringify({ error: "Não autenticado" }), { status: 401, headers: corsHeaders });

    const { data: isAdmin } = await admin.from("platform_admins").select("user_id").eq("user_id", user.id).maybeSingle();
    if (!isAdmin) return new Response(JSON.stringify({ error: "Acesso restrito" }), { status: 403, headers: corsHeaders });

    const { log_id } = await req.json();
    if (!log_id) return new Response(JSON.stringify({ error: "log_id obrigatório" }), { status: 400, headers: corsHeaders });

    const { data: row } = await admin.from("admin_impersonation_log").select("*").eq("id", log_id).maybeSingle();
    if (!row) return new Response(JSON.stringify({ error: "Log não encontrado" }), { status: 404, headers: corsHeaders });
    if (row.encerrado_em) return new Response(JSON.stringify({ ok: true, already: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const agora = new Date();
    const ini = new Date(row.iniciado_em);
    const dur = Math.floor((agora.getTime() - ini.getTime()) / 1000);

    const { error: upErr } = await admin
      .from("admin_impersonation_log")
      .update({ encerrado_em: agora.toISOString(), duracao_segundos: dur })
      .eq("id", log_id);
    if (upErr) throw upErr;

    return new Response(JSON.stringify({ ok: true, duracao_segundos: dur }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e) }), { status: 500, headers: corsHeaders });
  }
});
