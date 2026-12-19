/**
 * VENDY360-DOC — Layout do Platform Admin
 * Arquivo: src/routes/admin.tsx
 *
 * Shell do painel da plataforma: guarda de acesso (platform_admins), sidebar
 * agrupada (expandida/recolhida/drawer no mobile), header global com
 * breadcrumb + busca (Ctrl+K) + notificações + status, e <Outlet/> para os
 * módulos em /admin/*.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AdminSidebar } from "@/components/admin/layout/AdminSidebar";
import { AdminHeader, type AdminNotification } from "@/components/admin/layout/AdminHeader";
import { AdminSearch } from "@/components/admin/layout/AdminSearch";
import { adminPageTitle } from "@/components/admin/nav-config";

export const Route = createFileRoute("/admin")({
  component: AdminPlatform,
  head: () => ({
    meta: [
      { title: "Platform Admin — Vendy360" },
      {
        name: "description",
        content:
          "Painel administrativo da plataforma Vendy360: tenants, assinaturas, suporte, segurança e integrações.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Platform Admin — Vendy360" },
      { property: "og:description", content: "Painel administrativo interno do Vendy360." },
    ],
  }),
});

const COLLAPSE_KEY = "vendy360:admin:sidebar-collapsed";

function AdminPlatform() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [supportUnread, setSupportUnread] = useState(0);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);

  // Restaura preferência de sidebar recolhida
  useEffect(() => {
    if (typeof window === "undefined") return;
    setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      }
      return next;
    });
  }, []);

  // Guarda de acesso: apenas usuários em platform_admins
  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const { data, error } = await supabase
          .from("platform_admins")
          .select("user_id")
          .eq("user_id", user!.id)
          .maybeSingle();
        if (error) throw error;
        setIsAuthorized(Boolean(data));
      } catch (err) {
        console.error("Não autorizado:", err);
        setIsAuthorized(false);
      }
    };

    if (loading) return;
    if (!user) {
      navigate({ to: "/login", search: { redirect: "/admin" } });
      return;
    }
    checkAdmin();
  }, [loading, navigate, user]);

  // Atalho global Ctrl/Cmd + K para a busca
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Badge de chamados + feed de notificações (chamados, tenants novos, falhas de pagamento)
  useEffect(() => {
    if (!isAuthorized) return;

    const refresh = async () => {
      const [tickets, tenants, payments] = await Promise.all([
        supabase
          .from("support_tickets")
          .select("id, subject, status, unread_admin, last_message_at")
          .order("last_message_at", { ascending: false })
          .limit(10),
        supabase
          .from("tenants")
          .select("id, store_name, plan, created_at")
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("payment_events")
          .select("id, event_type, created_at")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      const list = tickets.data ?? [];
      setSupportUnread(list.reduce((sum, t) => sum + (t.unread_admin || 0), 0));

      const fmt = (iso: string | null) =>
        iso
          ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
          : "";

      const items: AdminNotification[] = [
        ...list
          .filter((t) => (t.unread_admin || 0) > 0)
          .map((t) => ({
            id: `ticket-${t.id}`,
            title: "Chamado aguardando resposta",
            description: t.subject ?? "Novo chamado de suporte",
            at: fmt(t.last_message_at),
            to: "/admin/suporte",
            read: false,
          })),
        ...(tenants.data ?? []).map((t) => ({
          id: `tenant-${t.id}`,
          title: "Novo tenant criado",
          description: `${t.store_name} • plano ${t.plan}`,
          at: fmt(t.created_at),
          to: "/admin/tenants",
          read: false,
        })),
        ...(payments.data ?? [])
          .filter((p: any) => String(p.event_type ?? "").includes("fail"))
          .map((p: any) => ({
            id: `payment-${p.id}`,
            title: "Falha de pagamento",
            description: p.event_type,
            at: fmt(p.created_at),
            to: "/admin/assinaturas",
            read: false,
          })),
      ].slice(0, 12);

      setNotifications(items);
    };

    refresh();
    const ch = supabase
      .channel("admin-shell-feed")
      .on("postgres_changes", { event: "*", schema: "public", table: "support_tickets" }, refresh)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [isAuthorized]);

  const feed = useMemo(
    () => notifications.map((n) => ({ ...n, read: n.read || readIds.includes(n.id) })),
    [notifications, readIds],
  );

  if (isAuthorized === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <Card className="max-w-md w-full border-none shadow-2xl p-8 text-center space-y-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-10 h-10 text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900">Acesso negado</h2>
            <p className="text-slate-500 font-bold mt-2">
              Esta área é restrita a administradores autorizados da plataforma.
            </p>
          </div>
          <Button
            className="w-full h-12 bg-slate-900 font-black rounded-xl"
            onClick={() => (window.location.href = "/")}
          >
            Voltar para o sistema
          </Button>
        </Card>
      </div>
    );
  }

  if (isAuthorized === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-black animate-pulse uppercase tracking-widest text-xs">
            Validando credenciais admin...
          </p>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-screen bg-[#F8FAFC] flex">
        {/* Sidebar desktop */}
        <aside
          className={`hidden lg:flex shrink-0 h-screen sticky top-0 transition-all duration-200 ${
            collapsed ? "w-[76px]" : "w-72"
          }`}
        >
          <AdminSidebar
            collapsed={collapsed}
            onToggleCollapsed={toggleCollapsed}
            pathname={pathname}
            supportBadge={supportUnread}
          />
        </aside>

        {/* Sidebar mobile (drawer) */}
        <Sheet open={mobileNav} onOpenChange={setMobileNav}>
          <SheetContent side="left" className="p-0 w-72">
            <AdminSidebar
              collapsed={false}
              onToggleCollapsed={() => setMobileNav(false)}
              pathname={pathname}
              supportBadge={supportUnread}
              onNavigate={() => setMobileNav(false)}
            />
          </SheetContent>
        </Sheet>

        <div className="flex-1 min-w-0 flex flex-col">
          <AdminHeader
            pageTitle={adminPageTitle(pathname)}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenMobileNav={() => setMobileNav(true)}
            notifications={feed}
            onMarkAllRead={() => setReadIds(notifications.map((n) => n.id))}
            onMarkRead={(id) => setReadIds((prev) => [...prev, id])}
          />
          <main className="flex-1 p-4 md:p-8 lg:p-10">
            <Outlet />
          </main>
        </div>

        <AdminSearch open={searchOpen} onOpenChange={setSearchOpen} />
      </div>
    </TooltipProvider>
  );
}
