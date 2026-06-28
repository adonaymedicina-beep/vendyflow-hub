/**
 * VENDY360-DOC — Layout autenticado /app
 * Arquivo: src/routes/app.tsx
 *
 * Shell do app: sidebar, topbar com TrialBanner fixo, paywall por trial/assinatura, CommandPalette (Ctrl+K) e <Outlet/> para subrotas.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppSidebar } from "@/components/layout/AppSidebar";

import { TrialBanner } from "@/components/TrialBanner";
import { ImpersonationBanner } from "@/components/ImpersonationBanner";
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
        throw redirect({ to: "/login", search: { mfa_required: "true" } });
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
        .eq("tenant_id", member?.tenant_id ?? "")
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
        throw redirect({ to: "/checkout", search: { plano: undefined, ciclo: undefined } });
      }
    }

    // Onboarding é opcional — o usuário pode pular e usar o sistema normalmente.
    // O banner OnboardingResumeBanner lembra de retomar quando quiser.
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#020617] overflow-hidden">
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <ImpersonationBanner />
        <div className="shrink-0 px-8 pt-4 max-w-[1600px] w-full mx-auto">
          <TrialBanner />
        </div>
        <main className="flex-1 overflow-y-auto">
          <div className="app-typography p-8 pt-4 max-w-[1600px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
