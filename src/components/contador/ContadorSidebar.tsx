/**
 * VENDY360-DOC — Sidebar do Portal Contador
 * Arquivo: src/components/contador/ContadorSidebar.tsx
 *
 * Menu lateral do portal do contador.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { IconBuilding, IconChartBar, IconFileText, IconCurrencyDollar, IconClipboardList, IconAlertCircle, IconLogout, IconChevronLeft, IconLayoutDashboard } from "@tabler/icons-react";
import { Link, useLocation } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { ScrollArea } from "@/components/ui/scroll-area";

interface SidebarItemProps {
  icon: any;
  label: string;
  href: string;
  active?: boolean;
}

const SidebarItem = ({ icon: Icon, label, href, active }: SidebarItemProps) => (
  <IconLink
    to={href}
    className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group",
      active 
        ? "bg-blue-600 text-white shadow-lg shadow-blue-200" 
        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
    )}
  >
    <Icon className={cn("w-5 h-5", active ? "text-white" : "group-hover:text-blue-600")} />
    <span className="font-semibold text-sm tracking-tight">{label}</span>
  </IconLink>
);

export function ContadorSidebar({ tenantSlug }: { tenantSlug: string }) {
  const { pathname } = useLocation();
  const { signOut } = useAuth();

  const menuItems = [
    { icon: IconLayoutDashboard, label: "Dashboard Fiscal", href: `/portal-contador/${tenantSlug}` },
    { icon: IconClipboardList, label: "Folhas de Pagamento", href: `/portal-contador/${tenantSlug}/folhas` },
    { icon: IconChartBar, label: "DRE & Fluxo", href: `/portal-contador/${tenantSlug}/dre` },
    { icon: IconCurrencyDollar, label: "Histórico de Vendas", href: `/portal-contador/${tenantSlug}/vendas` },
    { icon: IconAlertCircle, label: "Alertas de Impostos", href: `/portal-contador/${tenantSlug}/impostos` },
    { icon: IconFileText, label: "Documentos Fiscais", href: `/portal-contador/${tenantSlug}/documentos` },
  ];

  return (
    <aside className="w-72 h-screen border-r border-slate-100 bg-white flex flex-col shrink-0 animate-in slide-in-from-left duration-500">
      <div className="p-8">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white shadow-lg shadow-slate-200">
            <IconBuilding size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 leading-none">Portal Fiscal</h2>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mt-1">Contabilidade</p>
          </div>
        </div>

        <nav className="space-y-2">
          {menuItems.map((item) => (
            <SidebarItem
              key={item.href}
              {...item}
              active={pathname === item.href}
            />
          ))}
        </nav>
      </div>

      <div className="mt-auto p-8 space-y-4">
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">Modo Auditoria</p>
          <p className="text-xs font-semibold text-slate-900">Acesso Somente Leitura</p>
        </div>
        
        <Button 
          variant="ghost" 
          onClick={() => signOut()}
          className="w-full justify-start gap-3 px-4 py-3 rounded-2xl text-red-500 hover:bg-red-50 hover:text-red-600 transition-all font-semibold text-sm"
        >
          <IconLogout size={20} />
          Sair do Portal
        </Button>
      </div>
    </aside>
  );
}
