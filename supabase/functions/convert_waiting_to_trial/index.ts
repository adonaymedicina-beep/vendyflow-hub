/**
 * VENDY360-DOC — Edge Function — convert_waiting_to_trial
 *
 * Converte um lead da lista de espera (public.waitlist) em um tenant trial:
 *  1. Valida que o e-mail existe na waitlist e ainda não foi convertido.
 *  2. Cria um novo registro em public.tenants (status = 'trial', trial_ends_at = NOW() + 14 dias).
 *  3. Cria a assinatura inicial em public.subscriptions (status = 'trial').
 *  4. Marca o lead como convertido (convertido_em, tenant_id).
 *  5. Dispara o e-mail de boas-vindas via função welcome-email (best-effort).
 *
 * Apenas usuários presentes em platform_admins podem invocar.
 */

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40) || `loja-${Date.now()}`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    // ─── Autorização: somente platform_admins ───────────────────────────
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: userRes, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !userRes?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: isAdmin } = await admin
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", userRes.user.id)
      .maybeSingle();
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Input ──────────────────────────────────────────────────────────
    const body = await req.json().catch(() => ({}));
    const email: string | undefined = body?.email?.toString().trim().toLowerCase();
    if (!email) {
      return new Response(JSON.stringify({ error: "email é obrigatório" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Lead ───────────────────────────────────────────────────────────
    const { data: lead, error: leadErr } = await admin
      .from("waitlist")
      .select("id, nome, email, whatsapp, convertido_em, tenant_id")
      .ilike("email", email)
      .maybeSingle();
    if (leadErr) throw leadErr;
    if (!lead) {
      return new Response(JSON.stringify({ error: "Lead não encontrado" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (lead.convertido_em) {
      return new Response(JSON.stringify({ error: "Lead já convertido", tenant_id: lead.tenant_id }), {
        status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Slug único ─────────────────────────────────────────────────────
    const baseSlug = slugify(lead.nome || email.split("@")[0]);
    let slug = baseSlug;
    for (let i = 1; i < 25; i++) {
      const { data: existing } = await admin.from("tenants").select("id").eq("slug", slug).maybeSingle();
      if (!existing) break;
      slug = `${baseSlug}-${i}`;
    }

    // ─── Cria tenant ────────────────────────────────────────────────────
    const trialEnds = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data: tenant, error: tenantErr } = await admin
      .from("tenants")
      .insert({
        store_name: lead.nome || email.split("@")[0],
        slug,
        plan: "trial",
        status: "trial",
        trial_ends_at: trialEnds,
        whatsapp_phone: lead.whatsapp,
      })
      .select("id, slug, store_name")
      .single();
    if (tenantErr) throw tenantErr;

    // ─── Cria assinatura ───────────────────────────────────────────────
    const { error: subErr } = await admin.from("subscriptions").insert({
      tenant_id: tenant.id,
      plan: "trial",
      status: "trial",
      current_period_start: new Date().toISOString(),
      current_period_end: trialEnds,
      price_cents: 0,
    });
    if (subErr) console.error("subscription error", subErr);

    // ─── Marca lead como convertido ─────────────────────────────────────
    await admin
      .from("waitlist")
      .update({ convertido_em: new Date().toISOString(), tenant_id: tenant.id })
      .eq("id", lead.id);

    // ─── E-mail de boas-vindas (best-effort) ───────────────────────────
    try {
      await admin.functions.invoke("welcome-email", {
        body: {
          email: lead.email,
          name: lead.nome,
          planName: "Trial 14 dias",
          startDate: new Date().toISOString(),
          endDate: trialEnds,
          accessLink: `https://vendy360.com.br/auth?signup=${encodeURIComponent(lead.email)}`,
        },
      });
    } catch (e) {
      console.warn("welcome-email falhou", e);
    }

    return new Response(JSON.stringify({ success: true, tenant_id: tenant.id, slug: tenant.slug }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("convert_waiting_to_trial error", err);
    return new Response(JSON.stringify({ error: err?.message ?? "Erro interno" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
