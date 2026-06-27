/**
 * VENDY360-DOC — Admin · Onboarding Tracking (server functions)
 *
 * Lê o progresso de onboarding de todos os tenants combinando:
 *  - public.tenants
 *  - public.onboarding_phases (3 fases macro + active_step + updated_at)
 *  - public.onboarding_steps (eventos granulares por step)
 *  - public.admin_nudge_log (controle anti-spam de nudges)
 *
 * Envia nudges via Z-API admin (ADMIN_ZAPI_*).
 */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const ALL_STEPS = [
  "store_data",
  "first_product",
  "payment",
  "pdv_tour",
  "team",
  "whatsapp",
  "choose_plan",
] as const;

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Forbidden: platform admin only");
}

export type TenantOnboardingRow = {
  tenant_id: string;
  store_name: string;
  slug: string;
  created_at: string;
  status: string;
  whatsapp_phone: string | null;
  onboarding_completed_at: string | null;
  steps_completed: string[];
  progress_pct: number;
  active_step: string | null;
  last_progress_at: string;
  hours_since_progress: number;
  last_nudge_at: string | null;
};

export const listarOnboardingTenants = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<TenantOnboardingRow[]> => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: tenants, error: tErr } = await supabaseAdmin
      .from("tenants")
      .select("id, store_name, slug, status, whatsapp_phone, created_at, onboarding_completed_at")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (tErr) throw tErr;
    if (!tenants?.length) return [];

    const ids = tenants.map((t: any) => t.id);

    const [{ data: phases }, { data: steps }, { data: nudges }] = await Promise.all([
      supabaseAdmin.from("onboarding_phases").select("tenant_id, active_step, updated_at").in("tenant_id", ids),
      supabaseAdmin.from("onboarding_steps").select("tenant_id, step, completed_at").in("tenant_id", ids),
      supabaseAdmin.from("admin_nudge_log").select("tenant_id, enviado_em").in("tenant_id", ids).order("enviado_em", { ascending: false }),
    ]);

    const phaseByT = new Map<string, any>();
    (phases || []).forEach((p: any) => phaseByT.set(p.tenant_id, p));

    const stepsByT = new Map<string, { steps: string[]; latest: string }>();
    (steps || []).forEach((s: any) => {
      const cur = stepsByT.get(s.tenant_id) || { steps: [], latest: "1970-01-01" };
      cur.steps.push(s.step);
      if (s.completed_at > cur.latest) cur.latest = s.completed_at;
      stepsByT.set(s.tenant_id, cur);
    });

    const nudgeByT = new Map<string, string>();
    (nudges || []).forEach((n: any) => {
      if (!nudgeByT.has(n.tenant_id)) nudgeByT.set(n.tenant_id, n.enviado_em);
    });

    const now = Date.now();
    return tenants.map((t: any): TenantOnboardingRow => {
      const ph = phaseByT.get(t.id);
      const st = stepsByT.get(t.id) || { steps: [], latest: t.created_at };
      const lastProgress = [ph?.updated_at, st.latest, t.created_at].filter(Boolean).sort().pop()!;
      const completed = t.onboarding_completed_at ? ALL_STEPS.length : st.steps.length;
      const pct = t.onboarding_completed_at ? 100 : Math.round((completed / ALL_STEPS.length) * 100);
      const hours = Math.max(0, (now - new Date(lastProgress).getTime()) / 36e5);
      const activeStep =
        t.onboarding_completed_at ? null : ph?.active_step || ALL_STEPS.find((s) => !(st.steps as string[]).includes(s)) || null;
      return {
        tenant_id: t.id,
        store_name: t.store_name,
        slug: t.slug,
        created_at: t.created_at,
        status: t.status,
        whatsapp_phone: t.whatsapp_phone,
        onboarding_completed_at: t.onboarding_completed_at,
        steps_completed: st.steps,
        progress_pct: pct,
        active_step: activeStep,
        last_progress_at: lastProgress,
        hours_since_progress: Math.round(hours),
        last_nudge_at: nudgeByT.get(t.id) || null,
      };
    });
  });

export const enviarNudgeOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z.object({
      tenant_id: z.string().uuid(),
      mensagem: z.string().min(5).max(2000),
    }).parse(i),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Anti-spam: 24h
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data: recent } = await supabaseAdmin
      .from("admin_nudge_log")
      .select("id, enviado_em")
      .eq("tenant_id", data.tenant_id)
      .gte("enviado_em", since)
      .limit(1);
    if (recent && recent.length > 0) {
      throw new Error("Nudge já enviado nas últimas 24h.");
    }

    const { data: tenant, error: tErr } = await supabaseAdmin
      .from("tenants")
      .select("id, store_name, whatsapp_phone")
      .eq("id", data.tenant_id)
      .maybeSingle();
    if (tErr) throw tErr;
    if (!tenant?.whatsapp_phone) throw new Error("Tenant sem WhatsApp cadastrado.");

    const instance = process.env.ADMIN_ZAPI_INSTANCE_ID;
    const token = process.env.ADMIN_ZAPI_TOKEN;
    const clientToken = process.env.ADMIN_ZAPI_CLIENT_TOKEN;
    if (!instance || !token) throw new Error("Z-API admin não configurada (ADMIN_ZAPI_*).");

    const url = `https://api.z-api.io/instances/${instance}/token/${token}/send-text`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(clientToken ? { "Client-Token": clientToken } : {}),
      },
      body: JSON.stringify({ phone: tenant.whatsapp_phone.replace(/\D/g, ""), message: data.mensagem }),
    });
    if (!res.ok) throw new Error(`Z-API ${res.status}: ${await res.text()}`);

    const { error: logErr } = await supabaseAdmin.from("admin_nudge_log").insert({
      tenant_id: data.tenant_id,
      admin_user_id: context.userId,
      mensagem: data.mensagem,
    });
    if (logErr) throw logErr;

    return { ok: true, store_name: tenant.store_name };
  });

export const STEPS_LABELS: Record<string, string> = {
  store_data: "Dados da loja",
  first_product: "Primeiro produto",
  payment: "Pagamento",
  pdv_tour: "Tour pelo PDV",
  team: "Equipe",
  whatsapp: "Configurar WhatsApp",
  choose_plan: "Escolher plano",
};

export const ONBOARDING_STEPS = ALL_STEPS;
