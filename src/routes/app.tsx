/**
 * VENDY360-DOC — Layout autenticado /app
 * Arquivo: src/routes/app.tsx
 *
 * Shell do app: sidebar (drawer no mobile), topbar mobile com hambúrguer,
 * TrialBanner, paywall por trial/assinatura e <Outlet/> para subrotas.
 */

import { useEffect, useRef, useState } from "react";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { TrialBanner } from "@/components/TrialBanner";
import { supabase } from "@/integrations/supabase/client";
import { IconMenu2, IconX } from "@tabler/icons-react";
import { Logo } from "@/components/Logo";
import { ImpersonationBanner } from "@/components/ImpersonationBanner";
import { TopBar } from "@/components/layout/TopBar";
import { TopoSlotProvider, TopoSlotHost } from "@/components/layout/TopoSlot";
import { AreaTabs } from "@/components/layout/AreaTabs";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { PALETTE_ITEMS } from "@/lib/command-palette-items";
import { verifyServerSession } from "@/lib/auth-ssr.functions";
import { can, resourceForPath, type Role } from "@/lib/permissions";
import { BILLING_ENFORCED } from "@/lib/billing-config";

export const Route = createFileRoute("/app")({
  beforeLoad: async ({ location }) => {
    // Defesa em profundidade: no SSR não temos localStorage, então validamos
    // a sessão pelo cookie `sb-access-token` mantido pelo AuthContext.
    if (typeof window === "undefined") {
      const { authenticated } = await verifyServerSession();
      if (!authenticated) {
        throw redirect({ to: "/login", search: { redirect: location.href } });
      }
      // Sessão presente no servidor: as checagens profundas de
      // tenant/MFA/subscription rodam no cliente na hidratação.
      return;
    }

    const sessionResult = await supabase.auth.getSession();
    const session = sessionResult?.data?.session ?? null;

    if (!session) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }

    // Uma única RPC substitui 4 queries em cascata (platform_admins,
    // tenant_members, subscriptions, tenants).
    const { data: ctxRaw } = await supabase.rpc("get_app_context");
    const ctx = (ctxRaw ?? {}) as {
      is_platform_admin?: boolean;
      tenant_id?: string | null;
      role?: string | null;
      trial_ends_at?: string | null;
      subscription_status?: string | null;
      current_period_end?: string | null;
    };

    const isPlatformAdmin = !!ctx.is_platform_admin;
    const member = ctx.tenant_id ? { tenant_id: ctx.tenant_id, role: ctx.role ?? null } : null;

    if (!member && !isPlatformAdmin) {
      throw redirect({ to: "/completar-cadastro" });
    }

    if (member?.role === "admin") {
      const { data: mfa } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (mfa && mfa.nextLevel === "aal2" && mfa.currentLevel !== "aal2") {
        throw redirect({ to: "/login", search: { redirect: "", mfa_required: "true" } });
      }
    }

    // RBAC — defesa em profundidade (RLS já bloqueia a query no banco)
    if (!isPlatformAdmin && member?.role) {
      const resource = resourceForPath(location.pathname);
      if (resource && !can(member.role as Role, resource)) {
        throw redirect({ to: "/app", search: { denied: resource } });
      }
    }

    if (BILLING_ENFORCED && !isPlatformAdmin) {
      const now = Date.now();
      const subAtiva = !!(
        ctx.subscription_status &&
        (["active", "trialing"].includes(ctx.subscription_status) ||
          (ctx.subscription_status === "canceling" &&
            ctx.current_period_end &&
            new Date(ctx.current_period_end).getTime() > now))
      );
      const trialAtivo = !!(
        !subAtiva &&
        ctx.trial_ends_at &&
        new Date(ctx.trial_ends_at).getTime() > now
      );
      if (!subAtiva && !trialAtivo) {
        throw redirect({ to: "/checkout", search: { plano: undefined, ciclo: undefined } });
      }
    }
  },
  component: AppLayout,
});

/**
 * Menu lateral escondido no computador (mouse + tela larga) para dar a tela toda ao conteúdo.
 * Uma faixa invisível na borda esquerda abre o menu empurrando a tela para o lado (o conteúdo se reajusta); ele fecha ao tirar o mouse,
 * com uma pequena pausa, e fica aberto enquanto houver janela ou lista aberta a partir dele.
 * No celular/tablet (sem mouse) continua o botão de menu no topo.
 */
function HoverSidebar() {
  const [aberto, setAberto] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelar = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const abrir = () => {
    cancelar();
    setAberto(true);
  };
  const agendarFechar = () => {
    cancelar();
    timer.current = setTimeout(() => {
      // Janela de confirmação (Sair) ou lista (loja) aberta a partir do menu: não fecha agora.
      const aindaUsando = document.querySelector(
        '[role="alertdialog"], [role="dialog"], [role="menu"], [data-radix-popper-content-wrapper]',
      );
      if (aindaUsando) {
        agendarFechar();
        return;
      }
      setAberto(false);
    }, 350);
  };

  useEffect(() => cancelar, []);

  return (
    <div className="hidden desk:flex shrink-0">
      <div
        className="fixed inset-y-0 left-0 z-40 w-2.5"
        onMouseEnter={abrir}
        aria-hidden="true"
        data-testid="menu-borda"
      />
      <div
        data-testid="menu-lateral"
        data-aberto={aberto}
        onMouseEnter={abrir}
        onMouseLeave={agendarFechar}
        onFocus={abrir}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) agendarFechar();
        }}
        className={`h-screen shrink-0 overflow-hidden transition-[width,visibility] duration-200 ease-out ${
          aberto ? "w-[16.5rem] visible" : "w-0 invisible"
        }`}
      >
        <AppSidebar onNavigate={() => setAberto(false)} />
      </div>
    </div>
  );
}

function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  // Tema 2.0 vale só dentro do sistema logado (login e páginas públicas ficam como eram).
  useEffect(() => {
    document.documentElement.classList.add("tema-app");
    return () => document.documentElement.classList.remove("tema-app");
  }, []);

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
    <TopoSlotProvider>
      <div className="flex h-screen bg-background dark:bg-[#020617] overflow-hidden">
        {/* Menu lateral no computador: escondido; abre ao encostar o mouse na borda esquerda */}
        <HoverSidebar />

        {/* Sidebar Mobile - Drawer */}
        {mobileOpen && (
          <>
            <div
              className="desk:hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 animate-in fade-in"
              onClick={() => setMobileOpen(false)}
              aria-label="Fechar menu"
            />
            <div className="desk:hidden fixed inset-y-0 left-0 z-50 animate-in slide-in-from-left duration-200">
              <AppSidebar onNavigate={() => setMobileOpen(false)} />
            </div>
          </>
        )}

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <ImpersonationBanner />
          <header className="desk:hidden shrink-0 flex items-center justify-between gap-3 px-4 h-14 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800">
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

          <div className="shrink-0 px-4 sm:px-5 lg:px-8 pt-3 max-w-[2000px] w-full mx-auto">
            <TrialBanner />
          </div>
          <main className="flex-1 overflow-y-auto">
            <div className="app-typography p-4 sm:p-5 lg:px-8 lg:py-5 max-w-[2000px] mx-auto">
              <div className="mb-4 flex items-end">
                <div className="min-w-0 flex-1">
                  <AreaTabs />
                </div>
                <TopoSlotHost />
                <div className="ml-4 hidden shrink-0 lg:block">
                  <TopBar />
                </div>
              </div>
              <Outlet />
            </div>
          </main>
        </div>
        <CommandPalette items={PALETTE_ITEMS} />
      </div>
    </TopoSlotProvider>
  );
}
