/**
 * VENDY360-DOC — Sidebar do Painel Admin
 * Arquivo: src/components/admin/layout/AdminSidebar.tsx
 *
 * Navegação fixa em grupos para o painel /admin. Item ativo destacado
 * com background #EEEDFE e texto #3C3489. Em mobile colapsa para
 * apenas ícones.
 */

import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  Clock,
  UserMinus,
  Kanban,
  ListChecks,
  LifeBuoy,
  MessageSquare,
  UserCog,
  Send,
  Workflow,
  History,
  Flag,
  Smartphone,
  Brain,
  Rocket,
  Activity,
  Settings as SettingsIcon,
  ScrollText,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";

type Item = { to: string; label: string; icon: LucideIcon; exact?: boolean };
type Group = { label: string; items: Item[] };

const groups: Group[] = [
  {
    label: "Visão Geral",
    items: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }],
  },
  {
    label: "Tenants & Assinaturas",
    items: [
      { to: "/admin/tenants", label: "Tenants", icon: Building2 },
      { to: "/admin/assinaturas", label: "Assinaturas", icon: CreditCard },
      { to: "/admin/lista-espera", label: "Lista de Espera", icon: Clock },
      { to: "/admin/churns", label: "Churns", icon: UserMinus },
    ],
  },
  {
    label: "CRM de Assinantes",
    items: [
      { to: "/admin/crm/funil", label: "Funil", icon: Kanban },
      { to: "/admin/crm/acoes", label: "Ações", icon: ListChecks },
    ],
  },
  {
    label: "Suporte",
    items: [
      { to: "/admin/chamados", label: "Chamados", icon: LifeBuoy },
      { to: "/admin/acesso-impersonado", label: "Acesso Impersonado", icon: UserCog },
    ],
  },
  {
    label: "Comunicação",
    items: [
      { to: "/admin/broadcast", label: "Broadcast", icon: Send },
      { to: "/admin/automacoes", label: "Automações", icon: Workflow },
      { to: "/admin/historico-envios", label: "Histórico de Envios", icon: History },
    ],
  },
  {
    label: "Plataforma",
    items: [
      { to: "/admin/feature-flags", label: "Feature Flags", icon: Flag },
      { to: "/admin/whatsapp-instancias", label: "WhatsApp / Z-API", icon: Smartphone },
      { to: "/admin/consumo-ia", label: "Consumo IA", icon: Brain },
      { to: "/admin/onboarding-tracking", label: "Onboarding", icon: Rocket },
      { to: "/admin/health", label: "Health", icon: Activity },
      { to: "/admin/configuracoes", label: "Configurações", icon: SettingsIcon },
      { to: "/admin/logs", label: "Logs", icon: ScrollText },
    ],
  },
];

export function AdminSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const isActive = (it: Item) =>
    it.exact ? pathname === it.to : pathname === it.to || pathname.startsWith(it.to + "/");

  return (
    <aside className="w-16 md:w-72 bg-white border-r border-slate-100 flex flex-col h-screen sticky top-0 shrink-0">
      <div className="p-4 md:p-6 border-b border-slate-50 flex items-center justify-center md:justify-start">
        <div className="hidden md:block">
          <Logo height={64} />
          <p className="text-[10px] font-black text-[#3C3489] uppercase tracking-widest mt-1">
            Platform Admin
          </p>
        </div>
        <div className="md:hidden w-8 h-8 rounded-lg bg-[#3C3489] text-white grid place-items-center font-black">
          V
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 md:px-3 space-y-5">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="hidden md:block px-3 mb-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
              {g.label}
            </p>
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const active = isActive(it);
                const Icon = it.icon;
                return (
                  <li key={it.to}>
                    <Link
                      to={it.to}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-semibold transition-colors",
                        active
                          ? "bg-[#EEEDFE] text-[#3C3489]"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                      )}
                      title={it.label}
                    >
                      <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                      <span className="hidden md:inline truncate">{it.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
