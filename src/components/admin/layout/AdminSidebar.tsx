/**
 * VENDY360-DOC — Sidebar do Platform Admin
 * Arquivo: src/components/admin/layout/AdminSidebar.tsx
 *
 * Sidebar agrupada por contexto (Visão geral, Negócio, Operação, Produto,
 * Segurança, Administração), com estado expandido/recolhido, tooltips quando
 * recolhida e rodapé com MFA + perfil + sair.
 */

import { Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, ChevronsLeft, ChevronsRight, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Logo } from "@/components/Logo";
import { ADMIN_NAV } from "@/components/admin/nav-config";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface AdminSidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  pathname: string;
  supportBadge: number;
  onNavigate?: () => void;
}

export function AdminSidebar({
  collapsed,
  onToggleCollapsed,
  pathname,
  supportBadge,
  onNavigate,
}: AdminSidebarProps) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  // Sair do painel: encerra a sessão e volta para a home pública.
  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      navigate({ to: "/login" });
    }
  };

  const current = pathname.replace(/\/+$/, "") || "/admin";

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-100">
      <div
        className={cn(
          "flex items-center justify-between border-b border-slate-50",
          collapsed ? "p-4" : "px-6 py-5",
        )}
      >
        {collapsed ? (
          <Logo height={28} className="mx-auto" />
        ) : (
          <div className="flex flex-col gap-1">
            <Logo height={40} />
            <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">
              Platform Admin
            </p>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
          className={cn("h-8 w-8 text-slate-300 hover:text-slate-700", collapsed && "hidden")}
        >
          <ChevronsLeft className="w-4 h-4" />
        </Button>
      </div>

      {collapsed && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapsed}
          aria-label="Expandir menu"
          className="mx-auto mt-2 h-8 w-8 text-slate-300 hover:text-slate-700"
        >
          <ChevronsRight className="w-4 h-4" />
        </Button>
      )}

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {ADMIN_NAV.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 mb-2 text-[9px] font-black uppercase tracking-widest text-slate-300">
                {group.label}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const active =
                  current === item.to ||
                  (item.to !== "/admin" && current.startsWith(`${item.to}/`));
                const badge = item.badgeKey === "support" ? supportBadge : 0;

                const link = (
                  <Link
                    to={item.to}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "w-full flex items-center gap-3 rounded-xl font-black text-[13px] transition-all",
                      collapsed ? "justify-center px-0 py-3" : "px-3 py-2.5",
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-400 hover:bg-slate-50 hover:text-slate-700",
                    )}
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="flex-1 text-left">{item.label}</span>}
                    {badge > 0 && (
                      <span
                        className={cn(
                          "bg-red-500 text-white text-[10px] font-black rounded-full",
                          collapsed
                            ? "absolute translate-x-4 -translate-y-3 px-1.5"
                            : "px-2 py-0.5",
                        )}
                      >
                        {badge}
                      </span>
                    )}
                  </Link>
                );

                if (!collapsed) return <div key={item.to}>{link}</div>;

                return (
                  <Tooltip key={item.to}>
                    <TooltipTrigger asChild>
                      <div className="relative">{link}</div>
                    </TooltipTrigger>
                    <TooltipContent side="right" className="font-bold">
                      {item.label}
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className={cn("border-t border-slate-50", collapsed ? "p-3" : "p-4")}>
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSignOut}
                aria-label="Sair do painel"
                className="w-full h-9 text-slate-400 hover:text-red-500"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right" className="font-bold">
              Sair do painel
            </TooltipContent>
          </Tooltip>
        ) : (
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black text-slate-900 uppercase">MFA ativo</p>
                <p className="text-[8px] font-bold text-slate-400 uppercase">AAL2 protegido</p>
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-black text-slate-700 truncate">
                {user?.email ?? "Administrador"}
              </p>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                Platform owner
              </p>
            </div>
            <Button
              variant="ghost"
              className="w-full h-8 text-[10px] font-black uppercase text-slate-400 hover:text-red-500"
              onClick={handleSignOut}
            >
              <LogOut className="w-3.5 h-3.5 mr-2" />
              Sair do painel
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
