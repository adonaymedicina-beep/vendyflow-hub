// Edge Function: admin_impersonate
// Cria sessão de impersonação (apenas superadmin), registra início no log.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function b64url(input: string) {
  return btoa(input).replace(/=+$/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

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

    const { tenant_id } = await req.json();
    if (!tenant_id) return new Response(JSON.stringify({ error: "tenant_id obrigatório" }), { status: 400, headers: corsHeaders });

    // Buscar tenant e validar
    const { data: tenant } = await admin.from("tenants").select("id, store_name").eq("id", tenant_id).maybeSingle();
    if (!tenant) return new Response(JSON.stringify({ error: "Tenant não encontrado" }), { status: 404, headers: corsHeaders });

    // Verificar se algum membro do tenant é superadmin -> bloqueio
    const { data: members } = await admin.from("tenant_members").select("user_id").eq("tenant_id", tenant_id);
    if (members && members.length > 0) {
      const ids = members.map((m: any) => m.user_id);
      const { data: adminMembers } = await admin.from("platform_admins").select("user_id").in("user_id", ids);
      if (adminMembers && adminMembers.length > 0) {
        return new Response(JSON.stringify({ error: "Não é possível impersonar outro superadmin" }), { status: 403, headers: corsHeaders });
      }
    }

    // Insere log
    const { data: logRow, error: logErr } = await admin
      .from("admin_impersonation_log")
      .insert({ admin_user_id: user.id, tenant_id })
      .select("id, iniciado_em")
      .single();
    if (logErr) throw logErr;

    // Gera token simples (HMAC-like) com expiração 30 min — apenas marcador de sessão
    const exp = Math.floor(Date.now() / 1000) + 30 * 60;
    const payload = { tenant_id, impersonated: true, admin_id: user.id, log_id: logRow.id, exp };
    const token = b64url(JSON.stringify(payload));

    return new Response(
      JSON.stringify({
        token,
        log_id: logRow.id,
        tenant_name: tenant.store_name,
        tenant_id,
        exp,
        redirect_url: "/app",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e) }), { status: 500, headers: corsHeaders });
  }
});
