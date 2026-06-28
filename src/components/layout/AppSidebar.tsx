/**
 * VENDY360-DOC — Sidebar do App
 * Arquivo: src/components/layout/AppSidebar.tsx
 *
 * Menu lateral fixo com todas as seções do sistema (Vendas, Estoque, CRM, Financeiro, RH, IA, Suporte). Inclui logo, navegação por rota ativa e LojaSelector.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import * as React from "react";
import { IconLayoutDashboard, IconShoppingCart, IconCalculator, IconMessage, IconShoppingBag, IconUsers, IconStar, IconBell, IconPackage, BrainCircuit, IconRefresh, IconScan, IconTag, IconCurrencyDollar, IconFileText, IconTrendingUp, UsersRound, IconCalendar, IconBriefcase, IconSpeakerphone, IconSparkles, IconSettings, IconDatabase, IconShieldCheck, IconTruck, IconBuilding, IconChevronDown, IconLogout, IconMoon, IconSun, IconAward, IconTarget, IconHistory, ArrowRightLeft, IconLifebuoy, IconGift, IconShare, IconBuildingStore, IconLock, IconCreditCard, HardDrive, IconBolt } from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { LojaSelector } from "./LojaSelector";

import { useAuth } from "@/contexts/AuthContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";


interface NavItem {
  title: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
  roles?: string[];
  feature?: string;
}

interface NavGroup {
  title: string;
  icon: React.ReactNode;
  items: NavItem[];
  defaultOpen?: boolean;
}

const groups: NavGroup[] = [
  {
    title: "OPERAÇÃO",
    icon: <IconLayoutDashboard size={16} />,
    defaultOpen: true,
    items: [
      { title: "Dashboard", href: "/app", icon: <IconLayoutDashboard size={16} /> },
      { title: "PDV", href: "/app/pdv", icon: <IconShoppingCart size={16} />, feature: "pdv" },
      { title: "Caixa / Z", href: "/app/caixa", icon: <IconCalculator size={16} /> },
      { title: "Atendimentos", href: "/app/atendimentos", icon: <IconMessage size={16} /> },
      { title: "Malinha Fashion", href: "/app/malinhas", icon: <IconShoppingBag size={16} />, feature: "malinha" },
      { title: "Histórico de Vendas", href: "/app/vendas", icon: <IconHistory size={16} /> },
    ]
  },
  {
    title: "CLIENTES & RELACIONAMENTO",
    icon: <IconUsers size={16} />,
    items: [
      { title: "CRM", href: "/app/crm", icon: <IconUsers size={16} /> },
      { title: "Funil (Kanban)", href: "/app/crm/funil", icon: <IconUsers size={16} /> },
      { title: "Segmentos", href: "/app/crm/segmentos", icon: <IconUsers size={16} /> },
      
      { title: "NPS", href: "/app/nps", icon: <IconStar size={16} /> },
      { title: "CSAT (pós-atendimento)", href: "/app/csat", icon: <IconStar size={16} /> },
      
      { title: "Templates NPS", href: "/app/nps/templates", icon: <IconStar size={16} /> },
      { title: "Fidelidade", href: "/app/fidelidade", icon: <IconGift size={16} /> },
      { title: "Campanhas", href: "/app/campanhas", icon: <IconSpeakerphone size={16} /> },
      { title: "Cupons", href: "/app/cupons", icon: <IconTag size={16} /> },
      { title: "Automações de mensagens", href: "/app/automacoes", icon: <IconBolt size={16} /> },
      { title: "Indicações", href: "/app/indicacoes", icon: <IconShare size={16} /> },
      { title: "Central de Alertas", href: "/app/alertas", icon: <IconBell size={16} /> },
    ]
  },
  {
    title: "PRODUTOS & ESTOQUE",
    icon: <IconPackage size={16} />,
    items: [
      { title: "Visão Geral", href: "/app/produtos", icon: <IconPackage size={16} /> },
      { title: "Estoque Inteligente", href: "/app/estoque-inteligente", icon: <BrainCircuit className="w-4 h-4" />, feature: "estoque" },
      { title: "Lotes & Validade", href: "/app/estoque/lotes", icon: <IconPackage size={16} /> },
      { title: "Compre Junto", href: "/app/upsell", icon: <IconSparkles size={16} /> },
      { title: "Encomendas", href: "/app/encomendas", icon: <IconTruck size={16} /> },
      { title: "Trocas e Devoluções", href: "/app/trocas", icon: <IconRefresh size={16} /> },
      { title: "Conferência", href: "/app/conferencia", icon: <IconScan size={16} /> },
      { title: "Etiquetas", href: "/app/etiquetas", icon: <IconTag size={16} /> },
      { title: "Transferências", href: "/app/estoque/transferencias", icon: <ArrowRightLeft className="w-4 h-4" />, feature: "multi_loja" },
      { title: "Auditoria (Bipagem Dupla)", href: "/app/estoque/auditoria", icon: <IconShieldCheck size={16} /> },
    ]
  },

  {
    title: "FINANCEIRO",
    icon: <IconCurrencyDollar size={16} />,
    items: [
      { title: "Painel", href: "/app/financeiro", icon: <IconLayoutDashboard size={16} /> },
      { title: "Contas a Receber", href: "/app/financeiro/contas-receber", icon: <IconFileText size={16} /> },
      { title: "Crediário", href: "/app/financeiro/crediario", icon: <IconCreditCard size={16} /> },
      { title: "Carteira do Cliente", href: "/app/financeiro/carteira", icon: <IconCurrencyDollar size={16} /> },
      { title: "DRE & Fluxo", href: "/app/financeiro/dre", icon: <IconTrendingUp size={16} /> },
      { title: "Comissões", href: "/app/financeiro/comissoes", icon: <IconAward size={16} /> },
      { title: "Calendário Fiscal", href: "/app/fiscal/calendario", icon: <IconCalendar size={16} /> },
      { title: "Metas", href: "/app/metas", icon: <IconTarget size={16} /> },
      { title: "Taxas", href: "/app/financeiro/taxas", icon: <IconSettings size={16} /> },
      { title: "Portal do Contador", href: "/app/portal-contador", icon: <IconBriefcase size={16} /> },
    ]
  },
  {
    title: "RH & PESSOAS",
    icon: <UsersRound className="w-4 h-4" />,
    items: [
      { title: "Funcionários", href: "/app/rh/funcionarios", icon: <UsersRound className="w-4 h-4" /> },
      { title: "Controle de Ponto", href: "/app/rh/ponto", icon: <IconCalendar size={16} /> },
      { title: "Férias", href: "/app/rh/ferias", icon: <IconCalendar size={16} /> },
      { title: "Advertências", href: "/app/rh/advertencias", icon: <IconShieldCheck size={16} /> },
      { title: "Folha de Pagamento", href: "/app/rh/folha", icon: <IconCurrencyDollar size={16} /> },
    ]
  },
  {
    title: "IA & ASSISTENTES",
    icon: <IconSparkles size={16} />,
    items: [
      { title: "Lu Assistente (interno)", href: "/app/assistente", icon: <IconSparkles size={16} /> },
      { title: "Lu-Bot WhatsApp", href: "/app/lubot", icon: <IconMessage size={16} />, feature: "lubot_vendas_wpp" },
      { title: "Números WhatsApp", href: "/app/lubot/numeros", icon: <IconMessage size={16} />, feature: "lubot_vendas_wpp" },
      { title: "Consumo de IA", href: "/app/admin/consumo-ia", icon: <IconSparkles size={16} />, feature: "lubot_vendas_wpp" },
      { title: "Central IA", href: "/app/central-ia", icon: <IconSparkles size={16} />, feature: "central_ia" },
    ]
  },
  {
    title: "SUPORTE",
    icon: <IconLifebuoy size={16} />,
    defaultOpen: true,
    items: [
      { title: "Central de Ajuda", href: "/app/central-ajuda", icon: <IconLifebuoy size={16} /> },
      { title: "Abrir Chamado", href: "/app/chamados/novo", icon: <IconMessage size={16} /> },
    ]
  },
  {
    title: "ADMINISTRAÇÃO",
    icon: <IconSettings size={16} />,
    items: [
      { title: "Backups", href: "/app/backups", icon: <HardDrive className="w-4 h-4" /> },
      { title: "Configurações", href: "/app/configuracoes", icon: <IconSettings size={16} /> },
    ]
  }
];

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const [openGroup, setOpenGroup] = React.useState<string | null>("OPERAÇÃO");

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/", replace: true });
  };




  return (
    <div className="flex flex-col h-screen w-64 bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800 transition-all">
      {/* Header & Loja Selector */}
      <LojaSelector />

      <Separator className="opacity-50 mt-2" />



      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-3">
        <div className="space-y-1">
          {groups.map((group) => (
            <Collapsible
              key={group.title}
              open={openGroup === group.title}
              onOpenChange={() => setOpenGroup(openGroup === group.title ? null : group.title)}
            >
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "w-full h-8 px-2 justify-between hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs uppercase tracking-[0.12em] text-slate-500 transition-all",
                    openGroup === group.title && "text-blue-600"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    {group.icon}
                    {group.title}
                  </div>
                  <IconChevronDown className={cn("w-3.5 h-3.5 transition-transform", openGroup === group.title && "rotate-180")} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-0.5 pt-1 ml-3.5 border-l border-slate-100 dark:border-slate-800">
                {group.items.map((item) => (
                  <IconLink
                    key={item.href}
                    to={item.href}
                    className={cn(
                      "flex items-center justify-between pl-3 pr-2 py-1.5 text-[13px] font-medium rounded-md transition-all",
                      location.pathname === item.href
                        ? "bg-blue-50 dark:bg-blue-900/15 text-blue-600 font-semibold"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      {item.icon}
                      {item.title}
                    </div>
                    {item.badge && (
                      <Badge variant="secondary" className="h-4 px-1.5 text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-none">
                        {item.badge}
                      </Badge>
                    )}
                  </IconLink>
                ))}
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      </ScrollArea>


      {/* Footer */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 mb-4">
          <Avatar className="w-9 h-9 border-2 border-blue-100 dark:border-blue-900">
            <AvatarImage src="" />
            <AvatarFallback className="bg-blue-600 text-white font-semibold">
              {user?.email?.charAt(0).toUpperCase() ?? "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold dark:text-white truncate">
              {user?.email ?? "Usuário"}
            </span>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Proprietário</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" className="text-slate-500 hover:text-blue-600">
            <IconMoon size={16} />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-slate-500 hover:text-red-500 gap-2"
              >
                <IconLogout size={16} />
                Sair
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Sair do sistema?</AlertDialogTitle>
                <AlertDialogDescription>
                  Você será desconectado e precisará fazer login novamente para acessar o sistema.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleSignOut} className="bg-red-600 hover:bg-red-700">
                  Sair
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

    </div>
  );
}
