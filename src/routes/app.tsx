/**
 * VENDY360-DOC — Layout autenticado /app
 * Arquivo: src/routes/app.tsx
 *
 * Shell do app: sidebar (drawer no mobile), topbar mobile com hambúrguer,
 * TrialBanner, paywall por trial/assinatura e <Outlet/> para subrotas.
 */

import { useEffect, useState } from "react";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { TrialBanner } from "@/components/TrialBanner";
import { supabase } from "@/integrations/supabase/client";
import { IconMenu2, IconX } from "@tabler/icons-react";
import { Logo } from "@/components/Logo";
import { ImpersonationBanner } from "@/components/ImpersonationBanner";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { PALETTE_ITEMS } from "@/lib/command-palette-items";
import { verifyServerSession } from "@/lib/auth-ssr.functions";
import { can, resourceForPath, type Role } from "@/lib/permissions";

export const Route = createFileRoute("/app")({
  beforeLoad: async ({ location }) => {
    // Defesa em profundidade: no SSR não temos localStorage, então validamos
    // a sessão pelo cookie `sb-access-token` mantido pelo AuthContext.
    if (typeof window === "undefined") {
      const { authenticated } = await verifyServerSession();
      if (!authenticated) {
        throw redirect({ to: "/", search: { redirect: location.href } });
      }
      // Sessão presente no servidor: as checagens profundas de
      // tenant/MFA/subscription rodam no cliente na hidratação.
      return;
    }

    const sessionResult = await supabase.auth.getSession();
    const session = sessionResult?.data?.session ?? null;

    if (!session) {
      throw redirect({ to: "/", search: { redirect: location.href } });
    }

    const { data: isPlatformAdmin } = await supabase
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", session.user.id)
      .maybeSingle();

    const { data: members } = await supabase
      .from("tenant_members")
      .select("tenant_id, role")
      .eq("user_id", session.user.id)
      .eq("ativo", true)
      .order("created_at", { ascending: true })
      .limit(1);


    const member = members && members.length > 0 ? members[0] : null;

    if (!member && !isPlatformAdmin) {
      throw redirect({ to: "/completar-cadastro" });
    }

    if (member?.role === "admin") {
      const { data: mfa } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (mfa && mfa.nextLevel === "aal2" && mfa.currentLevel !== "aal2") {
        throw redirect({ to: "/login", search: { mfa_required: "true" } });
      }
    }

    // RBAC — defesa em profundidade (RLS já bloqueia a query no banco)
    if (!isPlatformAdmin && member?.role) {
      const resource = resourceForPath(location.pathname);
      if (resource && !can(member.role as Role, resource)) {
        throw redirect({ to: "/app", search: { denied: resource } });
      }
    }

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
  },
  component: AppLayout,
});

function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  // Toast quando o RBAC redireciona por falta de permissão (?denied=<resource>)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const denied = params.get("denied");
    if (denied) {
      toast.error("Sem permissão", {
        description: `Seu papel não permite acessar: ${denied}`,
      });
      params.delete("denied");
      const qs = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
    }
  }, []);

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#020617] overflow-hidden">
      {/* Sidebar Desktop (>= lg) */}
      <div className="hidden lg:flex shrink-0">
        <AppSidebar />
      </div>

      {/* Sidebar Mobile - Drawer */}
      {mobileOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 animate-in fade-in"
            onClick={() => setMobileOpen(false)}
            aria-label="Fechar menu"
          />
          <div className="lg:hidden fixed inset-y-0 left-0 z-50 animate-in slide-in-from-left duration-200">
            <AppSidebar onNavigate={() => setMobileOpen(false)} />
          </div>
        </>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <ImpersonationBanner />
        <header className="lg:hidden shrink-0 flex items-center justify-between gap-3 px-4 h-14 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
            aria-label="Abrir menu"
          >
            <IconMenu2 size={20} stroke={1.75} />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <Logo className="h-7 w-auto" />
          </div>
          <div className="w-9" />
        </header>

        <div className="shrink-0 px-4 sm:px-6 lg:px-8 pt-3 max-w-[1600px] w-full mx-auto">
          <TrialBanner />
        </div>
        <main className="flex-1 overflow-y-auto">
          <div className="app-typography p-4 sm:p-6 lg:p-8 lg:pt-4 max-w-[1600px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
      <CommandPalette items={PALETTE_ITEMS} />
    </div>
  );
}
