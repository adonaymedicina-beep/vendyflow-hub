/**
 * VENDY360-DOC — Navegação do Platform Admin
 * Arquivo: src/components/admin/nav-config.ts
 *
 * Fonte única da navegação do painel administrativo da plataforma.
 * Cada item aponta para uma rota própria em /admin/*.
 */

import {
  BarChart3,
  Building2,
  Users,
  DollarSign,
  LineChart,
  LifeBuoy,
  MessageSquare,
  Smartphone,
  Plug,
  Flag,
  Clock,
  ScrollText,
  ShieldCheck,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type AdminPermission =
  | "dashboard.view"
  | "tenants.view"
  | "users.view"
  | "billing.view"
  | "analytics.view"
  | "support.view"
  | "campaigns.view"
  | "integrations.view"
  | "flags.view"
  | "waitlist.view"
  | "audit.view"
  | "security.view"
  | "settings.view";

export interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  permission: AdminPermission;
  badgeKey?: "support";
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "Visão geral",
    items: [{ to: "/admin", label: "Dashboard", icon: BarChart3, permission: "dashboard.view" }],
  },
  {
    label: "Negócio",
    items: [
      { to: "/admin/tenants", label: "Tenants", icon: Building2, permission: "tenants.view" },
      { to: "/admin/usuarios", label: "Usuários", icon: Users, permission: "users.view" },
      {
        to: "/admin/assinaturas",
        label: "Assinaturas",
        icon: DollarSign,
        permission: "billing.view",
      },
      { to: "/admin/analytics", label: "Analytics", icon: LineChart, permission: "analytics.view" },
    ],
  },
  {
    label: "Operação",
    items: [
      {
        to: "/admin/suporte",
        label: "Suporte / Chamados",
        icon: LifeBuoy,
        permission: "support.view",
        badgeKey: "support",
      },
      {
        to: "/admin/comunicacoes",
        label: "Comunicações",
        icon: MessageSquare,
        permission: "campaigns.view",
      },
      {
        to: "/admin/whatsapp",
        label: "WhatsApp / Z-API",
        icon: Smartphone,
        permission: "integrations.view",
      },
      {
        to: "/admin/integracoes",
        label: "Integrações",
        icon: Plug,
        permission: "integrations.view",
      },
    ],
  },
  {
    label: "Produto",
    items: [
      { to: "/admin/feature-flags", label: "Feature Flags", icon: Flag, permission: "flags.view" },
      { to: "/admin/waitlist", label: "Waitlist", icon: Clock, permission: "waitlist.view" },
    ],
  },
  {
    label: "Segurança",
    items: [
      { to: "/admin/audit-log", label: "Audit Log", icon: ScrollText, permission: "audit.view" },
      {
        to: "/admin/seguranca",
        label: "Segurança",
        icon: ShieldCheck,
        permission: "security.view",
      },
    ],
  },
  {
    label: "Administração",
    items: [
      {
        to: "/admin/configuracoes",
        label: "Configurações",
        icon: Settings,
        permission: "settings.view",
      },
    ],
  },
];

/** Título legível da rota atual (usado no breadcrumb e no <head> lógico). */
export function adminPageTitle(pathname: string): string {
  const p = pathname.replace(/\/+$/, "") || "/admin";
  for (const group of ADMIN_NAV) {
    const hit = group.items.find((i) => i.to === p);
    if (hit) return hit.label;
  }
  if (p.startsWith("/admin/tenants/")) return "Detalhes do tenant";
  return "Dashboard";
}
