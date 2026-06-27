// Edge Function: admin_broadcast
// Modes: 'count' (retorna apenas total) | 'send' (cria log e envia)
// Apenas superadmin. WhatsApp via Z-API admin (env), e-mail via Resend.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Segmento = {
  ativos?: boolean;
  trials?: boolean;
  plano_starter?: boolean;
  plano_profissional?: boolean;
  plano_empresarial?: boolean;
  trial_expirando_3d?: boolean;
  inadimplentes?: boolean;
  tag?: string | null;
};

async function resolveTenants(admin: any, segmento: Segmento) {
  // Inicia com tenants não deletados
  let q = admin.from("tenants").select("id, store_name, plan, status, trial_ends_at, whatsapp_phone").is("deleted_at", null);

  const orFilters: string[] = [];
  if (segmento.ativos) orFilters.push("status.eq.active");
  if (segmento.trials) orFilters.push("status.eq.trial");
  if (segmento.plano_starter) orFilters.push("plan.eq.starter");
  if (segmento.plano_profissional) orFilters.push("plan.eq.profissional");
  if (segmento.plano_empresarial) orFilters.push("plan.eq.empresarial");

  let { data: tenants, error } = orFilters.length
    ? await q.or(orFilters.join(","))
    : await q;
  if (error) throw error;
  tenants = tenants ?? [];

  if (segmento.trial_expirando_3d) {
    const now = new Date();
    const in3d = new Date(now.getTime() + 3 * 86400000);
    tenants = tenants.filter((t: any) =>
      t.status === "trial" && t.trial_ends_at && new Date(t.trial_ends_at) >= now && new Date(t.trial_ends_at) <= in3d
    );
  }

  if (segmento.inadimplentes) {
    const ids = tenants.map((t: any) => t.id);
    if (ids.length) {
      const { data: subs } = await admin.from("subscriptions").select("tenant_id").in("tenant_id", ids).eq("status", "inadimplente");
      const inadIds = new Set((subs ?? []).map((s: any) => s.tenant_id));
      tenants = tenants.filter((t: any) => inadIds.has(t.id));
    } else tenants = [];
  }

  if (segmento.tag) {
    const { data: tagged } = await admin.from("admin_tenant_tags").select("tenant_id").eq("tag", segmento.tag);
    const ids = new Set((tagged ?? []).map((r: any) => r.tenant_id));
    tenants = tenants.filter((t: any) => ids.has(t.id));
  }

  return tenants;
}

function applyVars(template: string, ctx: { nome_loja: string; nome_responsavel: string; plano: string; vencimento: string }) {
  return template
    .replaceAll("{{nome_loja}}", ctx.nome_loja)
    .replaceAll("{{nome_responsavel}}", ctx.nome_responsavel)
    .replaceAll("{{plano}}", ctx.plano)
    .replaceAll("{{vencimento}}", ctx.vencimento);
}

async function sendWhatsapp(phone: string, message: string) {
  const instance = Deno.env.get("ADMIN_ZAPI_INSTANCE_ID");
  const token = Deno.env.get("ADMIN_ZAPI_TOKEN");
  const clientToken = Deno.env.get("ADMIN_ZAPI_CLIENT_TOKEN");
  if (!instance || !token) throw new Error("Z-API admin não configurada");
  const url = `https://api.z-api.io/instances/${instance}/token/${token}/send-text`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(clientToken ? { "Client-Token": clientToken } : {}) },
    body: JSON.stringify({ phone: phone.replace(/\D/g, ""), message }),
  });
  if (!res.ok) throw new Error(`Z-API ${res.status}: ${await res.text()}`);
}

async function sendEmail(to: string, subject: string, html: string) {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) throw new Error("RESEND_API_KEY ausente");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      from: Deno.env.get("ADMIN_BROADCAST_FROM") ?? "Vendy360 <no-reply@vendy360.com.br>",
      to: [to],
      subject,
      html,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return new Response(JSON.stringify({ error: "Não autorizado" }), { status: 401, headers: corsHeaders });

    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
    });
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: { user }, error: uErr } = await userClient.auth.getUser();
    if (uErr || !user) return new Response(JSON.stringify({ error: "Não autenticado" }), { status: 401, headers: corsHeaders });

    const { data: pa } = await admin.from("platform_admins").select("user_id").eq("user_id", user.id).maybeSingle();
    if (!pa) return new Response(JSON.stringify({ error: "Acesso restrito" }), { status: 403, headers: corsHeaders });

    const body = await req.json();
    const mode: "count" | "send" | "preview" = body.mode ?? "send";
    const segmento: Segmento = body.segmento ?? {};

    const tenants = await resolveTenants(admin, segmento);

    if (mode === "count") {
      return new Response(JSON.stringify({ total: tenants.length }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (mode === "preview") {
      return new Response(JSON.stringify({ total: tenants.length, sample: tenants[0] ?? null }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // SEND mode
    const { canal, mensagem, assunto_email, agendado_para } = body as {
      canal: "whatsapp" | "email" | "ambos";
      mensagem: string;
      assunto_email?: string;
      agendado_para?: string | null;
    };

    if (!canal || !mensagem) return new Response(JSON.stringify({ error: "canal/mensagem obrigatórios" }), { status: 400, headers: corsHeaders });

    const isScheduled = !!agendado_para && new Date(agendado_para) > new Date();

    const { data: logRow, error: logErr } = await admin.from("admin_broadcast_log").insert({
      admin_user_id: user.id,
      segmento,
      canal,
      mensagem,
      assunto_email,
      total_destinatarios: tenants.length,
      status: isScheduled ? "agendado" : "enviando",
      agendado_para: agendado_para ?? null,
      iniciado_em: isScheduled ? null : new Date().toISOString(),
    }).select("id").single();
    if (logErr) throw logErr;
    const logId = logRow.id;

    if (isScheduled) {
      // TODO: integrar com pg_cron para disparar no horário
      return new Response(JSON.stringify({ log_id: logId, scheduled: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Buscar e-mails dos donos
    let emailsByTenant: Record<string, string> = {};
    if (canal === "email" || canal === "ambos") {
      const ids = tenants.map((t: any) => t.id);
      const { data: owners } = await admin.rpc("admin_get_tenant_owners", { p_tenant_ids: ids });
      (owners ?? []).forEach((o: any) => { emailsByTenant[o.tenant_id] = o.email ?? ""; });
    }

    let enviados = 0;
    let falhas = 0;

    for (const t of tenants) {
      const ctx = {
        nome_loja: t.store_name ?? "",
        nome_responsavel: "",
        plano: t.plan ?? "",
        vencimento: t.trial_ends_at ? new Date(t.trial_ends_at).toLocaleDateString("pt-BR") : "",
      };
      const msg = applyVars(mensagem, ctx);

      try {
        if (canal === "whatsapp" || canal === "ambos") {
          if (!t.whatsapp_phone) throw new Error("sem whatsapp");
          await sendWhatsapp(t.whatsapp_phone, msg);
        }
        if (canal === "email" || canal === "ambos") {
          const to = emailsByTenant[t.id];
          if (!to) throw new Error("sem email");
          await sendEmail(to, assunto_email ?? "Mensagem Vendy360", `<p>${msg.replaceAll("\n", "<br/>")}</p>`);
        }
        enviados++;
      } catch (_e) {
        falhas++;
      }
    }

    await admin.from("admin_broadcast_log").update({
      enviados, falhas, status: "concluido", concluido_em: new Date().toISOString(),
    }).eq("id", logId);

    return new Response(JSON.stringify({ log_id: logId, enviados, falhas }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message ?? "Erro" }), { status: 500, headers: corsHeaders });
  }
});
