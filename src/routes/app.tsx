import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { HelpFloatingButton } from "@/components/support/HelpFloatingButton";
import { LuFloatingButton } from "@/components/lubot/LuFloatingButton";
import { TrialBanner } from "@/components/TrialBanner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app")({
  beforeLoad: async ({ location }) => {
    // Skip auth checks during SSR — browser APIs aren't available
    if (typeof window === "undefined") return;

    const sessionResult = await supabase.auth.getSession();
    const session = sessionResult?.data?.session ?? null;

    if (!session) {
      throw redirect({
        to: "/",
        search: {
          redirect: location.href,
        },
      });
    }

    // MFA check
    const { data: member } = await supabase
      .from("tenant_members")
      .select("tenant_id, role")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (member?.role === 'admin' || member?.role === 'owner') {
      const { data: mfa } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (mfa && mfa.nextLevel === 'aal2' && mfa.currentLevel !== 'aal2') {
        console.warn("MFA (AAL2) is mandatory for admin roles.");
      }
    }

    // Paywall: bloqueia o /app se o usuário não tiver assinatura ativa/trial.
    // Admins da plataforma têm bypass.
    const { data: isPlatformAdmin } = await supabase
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (!isPlatformAdmin) {
      const now = Date.now();

      const { data: sub } = await supabase
        .from("subscriptions")
        .select("status, current_period_end")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      const subAtiva = sub && (
        ["active", "trialing"].includes(sub.status) ||
        (sub.status === "canceling" && sub.current_period_end && new Date(sub.current_period_end).getTime() > now)
      );

      // Trial do tenant (usuário recém-cadastrado ainda não tem subscription).
      let trialAtivo = false;
      if (!subAtiva && member?.tenant_id) {
        const { data: t } = await supabase
          .from("tenants")
          .select("trial_ends_at")
          .eq("id", member.tenant_id)
          .maybeSingle();
        trialAtivo = !!(t?.trial_ends_at && new Date(t.trial_ends_at).getTime() > now);
      }

      if (!subAtiva && !trialAtivo) {
        throw redirect({ to: "/checkout" });
      }
    }

    // Gate de onboarding — Fase 1 (essencial) bloqueia o /app.
    // Admins da plataforma têm bypass.
    if (!isPlatformAdmin && member?.tenant_id) {
      const { data: phases } = await supabase
        .from("onboarding_phases" as any)
        .select("phase1_complete")
        .eq("tenant_id", member.tenant_id)
        .maybeSingle();

      if (!phases || !(phases as any).phase1_complete) {
        throw redirect({ to: "/onboarding" });
      }
    }
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#020617] overflow-hidden">
      <AppSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8 max-w-[1600px] mx-auto">
          <TrialBanner />
          <Outlet />
        </div>
      </main>
      <HelpFloatingButton />
      <LuFloatingButton />
    </div>
  );
}
