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
import {
  LayoutDashboard,
  ShoppingCart,
  Calculator,
  MessageSquare,
  ShoppingBag,
  Users,
  Star,
  Bell,
  Package,
  BrainCircuit,
  RefreshCcw,
  Scan,
  Tag,
  DollarSign,
  FileText,
  TrendingUp,
  UsersRound,
  Calendar,
  Briefcase,
  Megaphone,
  Sparkles,
  Settings,
  Database,
  ShieldCheck,
  Truck,
  Building2,
  ChevronDown,
  LogOut,
  Award,
  Target,
  History as HistoryIcon,
  ArrowRightLeft,
  LifeBuoy,
  Gift,
  Share2,
  Store,
  Lock,
  CreditCard,
  HardDrive,
  Zap,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { LojaSelector } from "./LojaSelector";
import { useMyRole } from "@/hooks/use-role";
import { can, resourceForPath } from "@/lib/permissions";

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

export interface NavItem {
  title: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
  roles?: string[];
  feature?: string;
}

export interface NavGroup {
  title: string;
  icon: React.ReactNode;
  items: NavItem[];
  defaultOpen?: boolean;
}

const gruposAntigos: NavGroup[] = [
  {
    title: "OPERAÇÃO",
    icon: <LayoutDashboard className="w-4 h-4" />,
    defaultOpen: true,
    items: [
      { title: "Hoje", href: "/app/hoje", icon: <Calendar className="w-4 h-4" /> },
      { title: "Dashboard", href: "/app", icon: <LayoutDashboard className="w-4 h-4" /> },
      {
        title: "Inteligência",
        href: "/app/inteligencia",
        icon: <BrainCircuit className="w-4 h-4" />,
      },
      { title: "Ranking e bônus", href: "/app/ranking", icon: <Star className="w-4 h-4" /> },
      {
        title: "PDV",
        href: "/app/pdv",
        icon: <ShoppingCart className="w-4 h-4" />,
        feature: "pdv",
      },
      { title: "Caixa / Z", href: "/app/caixa", icon: <Calculator className="w-4 h-4" /> },

      {
        title: "Malinha Fashion",
        href: "/app/malinhas",
        icon: <ShoppingBag className="w-4 h-4" />,
        feature: "malinha",
      },
      {
        title: "Histórico de Vendas",
        href: "/app/vendas",
        icon: <HistoryIcon className="w-4 h-4" />,
      },
    ],
  },
  {
    title: "CLIENTES & RELACIONAMENTO",
    icon: <Users className="w-4 h-4" />,
    items: [
      { title: "CRM", href: "/app/crm", icon: <Users className="w-4 h-4" /> },
      {
        title: "Histórico do cliente",
        href: "/app/crm/historico",
        icon: <HistoryIcon className="w-4 h-4" />,
      },
      { title: "Funil (Kanban)", href: "/app/crm/funil", icon: <Users className="w-4 h-4" /> },
      { title: "Segmentos", href: "/app/crm/segmentos", icon: <Users className="w-4 h-4" /> },

      { title: "NPS", href: "/app/nps", icon: <Star className="w-4 h-4" /> },
      { title: "CSAT (pós-atendimento)", href: "/app/csat", icon: <Star className="w-4 h-4" /> },
      { title: "Fidelidade", href: "/app/fidelidade", icon: <Gift className="w-4 h-4" /> },
      { title: "Campanhas", href: "/app/campanhas", icon: <Megaphone className="w-4 h-4" /> },
      { title: "Cupons", href: "/app/cupons", icon: <Tag className="w-4 h-4" /> },
      {
        title: "Automações de mensagens",
        href: "/app/automacoes",
        icon: <Zap className="w-4 h-4" />,
      },
      { title: "Indicações", href: "/app/indicacoes", icon: <Share2 className="w-4 h-4" /> },
      { title: "Central de Alertas", href: "/app/alertas", icon: <Bell className="w-4 h-4" /> },
    ],
  },
  {
    title: "PRODUTOS & ESTOQUE",
    icon: <Package className="w-4 h-4" />,
    items: [
      { title: "Visão Geral", href: "/app/produtos", icon: <Package className="w-4 h-4" /> },
      { title: "Compras / Entrada", href: "/app/compras", icon: <Truck className="w-4 h-4" /> },
      {
        title: "Estoque Inteligente",
        href: "/app/estoque-inteligente",
        icon: <BrainCircuit className="w-4 h-4" />,
        feature: "estoque",
      },
      {
        title: "Lotes & Validade",
        href: "/app/estoque/lotes",
        icon: <Package className="w-4 h-4" />,
      },
      { title: "Compre Junto", href: "/app/upsell", icon: <Sparkles className="w-4 h-4" /> },
      { title: "Encomendas", href: "/app/encomendas", icon: <Truck className="w-4 h-4" /> },
      { title: "Reservas", href: "/app/reservas", icon: <Tag className="w-4 h-4" /> },
      { title: "Lista de espera", href: "/app/lista-espera", icon: <Bell className="w-4 h-4" /> },
      {
        title: "Trocas e Devoluções",
        href: "/app/trocas",
        icon: <RefreshCcw className="w-4 h-4" />,
      },
      { title: "Conferência", href: "/app/conferencia", icon: <Scan className="w-4 h-4" /> },
      { title: "Etiquetas", href: "/app/etiquetas", icon: <Tag className="w-4 h-4" /> },
      {
        title: "Transferências",
        href: "/app/estoque/transferencias",
        icon: <ArrowRightLeft className="w-4 h-4" />,
        feature: "multi_loja",
      },
      {
        title: "Auditoria (Bipagem Dupla)",
        href: "/app/estoque/auditoria",
        icon: <ShieldCheck className="w-4 h-4" />,
      },
      {
        title: "Histórico de Estoque",
        href: "/app/estoque/historico",
        icon: <HistoryIcon className="w-4 h-4" />,
      },
    ],
  },

  {
    title: "FINANCEIRO",
    icon: <DollarSign className="w-4 h-4" />,
    items: [
      { title: "Painel", href: "/app/financeiro", icon: <LayoutDashboard className="w-4 h-4" /> },
      {
        title: "Recebimentos",
        href: "/app/financeiro/recebimentos",
        icon: <CreditCard className="w-4 h-4" />,
      },
      {
        title: "Carteira do Cliente",
        href: "/app/financeiro/carteira",
        icon: <DollarSign className="w-4 h-4" />,
      },
      {
        title: "DRE & Fluxo",
        href: "/app/financeiro/dre",
        icon: <TrendingUp className="w-4 h-4" />,
      },
      {
        title: "Comissões",
        href: "/app/financeiro/comissoes",
        icon: <Award className="w-4 h-4" />,
      },
      {
        title: "Calendário Fiscal",
        href: "/app/fiscal/calendario",
        icon: <Calendar className="w-4 h-4" />,
      },
      { title: "Metas", href: "/app/metas", icon: <Target className="w-4 h-4" /> },
      { title: "Taxas", href: "/app/financeiro/taxas", icon: <Settings className="w-4 h-4" /> },
      { title: "Custos", href: "/app/financeiro/custos", icon: <DollarSign className="w-4 h-4" /> },
      {
        title: "Portal do Contador",
        href: "/app/portal-contador",
        icon: <Briefcase className="w-4 h-4" />,
      },
    ],
  },
  {
    title: "RH & PESSOAS",
    icon: <UsersRound className="w-4 h-4" />,
    items: [
      {
        title: "Funcionários",
        href: "/app/rh/funcionarios",
        icon: <UsersRound className="w-4 h-4" />,
      },
      { title: "Controle de Ponto", href: "/app/rh/ponto", icon: <Calendar className="w-4 h-4" /> },
      { title: "Escala", href: "/app/rh/escala", icon: <Calendar className="w-4 h-4" /> },
      { title: "Férias", href: "/app/rh/ferias", icon: <Calendar className="w-4 h-4" /> },
      {
        title: "Advertências",
        href: "/app/rh/advertencias",
        icon: <ShieldCheck className="w-4 h-4" />,
      },
      {
        title: "Folha de Pagamento",
        href: "/app/rh/folha",
        icon: <DollarSign className="w-4 h-4" />,
      },
    ],
  },
  {
    title: "IA & ASSISTENTES",
    icon: <Sparkles className="w-4 h-4" />,
    items: [
      {
        title: "Lu Assistente (interno)",
        href: "/app/assistente",
        icon: <Sparkles className="w-4 h-4" />,
      },
      {
        title: "Assistente Lu (config)",
        href: "/app/configuracoes/assistente",
        icon: <Settings className="w-4 h-4" />,
      },
      {
        title: "Lu-Bot WhatsApp",
        href: "/app/lubot",
        icon: <MessageSquare className="w-4 h-4" />,
        feature: "lubot_vendas_wpp",
      },
      {
        title: "Números WhatsApp",
        href: "/app/lubot/numeros",
        icon: <MessageSquare className="w-4 h-4" />,
        feature: "lubot_vendas_wpp",
      },
      {
        title: "Consumo de IA",
        href: "/app/admin/consumo-ia",
        icon: <Sparkles className="w-4 h-4" />,
        feature: "lubot_vendas_wpp",
      },
    ],
  },
  {
    title: "SUPORTE",
    icon: <LifeBuoy className="w-4 h-4" />,
    defaultOpen: true,
    items: [
      {
        title: "Central de Ajuda",
        href: "/app/central-ajuda",
        icon: <LifeBuoy className="w-4 h-4" />,
      },
      {
        title: "Abrir Chamado",
        href: "/app/chamados/novo",
        icon: <MessageSquare className="w-4 h-4" />,
      },
    ],
  },
  {
    title: "CONFIGURAÇÕES",
    icon: <Settings className="w-4 h-4" />,
    items: [
      {
        title: "Configuração geral",
        href: "/app/configuracoes",
        icon: <Store className="w-4 h-4" />,
      },
      { title: "Equipe & acessos", href: "/app/equipe", icon: <Users className="w-4 h-4" /> },
      { title: "Lojas", href: "/app/configuracoes/lojas", icon: <Building2 className="w-4 h-4" /> },
      {
        title: "Limites de desconto",
        href: "/app/configuracoes/descontos",
        icon: <Tag className="w-4 h-4" />,
      },
      { title: "Importação", href: "/app/importacao", icon: <Database className="w-4 h-4" /> },
      { title: "Notas fiscais", href: "/app/fiscal/notas", icon: <FileText className="w-4 h-4" /> },
      { title: "Backups", href: "/app/backups", icon: <HardDrive className="w-4 h-4" /> },
      {
        title: "Cancelar assinatura",
        href: "/app/configuracoes/cancelamento",
        icon: <CreditCard className="w-4 h-4" />,
      },
    ],
  },
];

// Nova organização (etapa 1): mesmas rotas e permissões, agrupadas em áreas.
const AREAS = [
  "Hoje",
  "Vender",
  "Produtos e estoque",
  "Clientes",
  "Dinheiro",
  "Equipe",
  "Lu",
  "Análises",
  "Configurações",
  "Ajuda",
] as const;
const AREAS_FIXAS = ["Hoje", "Vender"];
const areaDoItem = (grupo: string, href: string): (typeof AREAS)[number] => {
  if (href === "/app/hoje" || href === "/app" || href === "/app/alertas") return "Hoje";
  if (href === "/app/inteligencia") return "Análises";
  if (href === "/app/ranking" || href === "/app/metas" || href === "/app/equipe") return "Equipe";
  if (href === "/app/fiscal/notas") return "Dinheiro";
  if (
    [
      "/app/pdv",
      "/app/caixa",
      "/app/malinhas",
      "/app/vendas",
      "/app/encomendas",
      "/app/reservas",
    ].includes(href) ||
    href.startsWith("/app/trocas")
  )
    return "Vender";
  switch (grupo) {
    case "OPERAÇÃO":
      return "Vender";
    case "CLIENTES & RELACIONAMENTO":
      return "Clientes";
    case "PRODUTOS & ESTOQUE":
      return "Produtos e estoque";
    case "FINANCEIRO":
      return "Dinheiro";
    case "RH & PESSOAS":
      return "Equipe";
    case "IA & ASSISTENTES":
      return "Lu";
    case "SUPORTE":
      return "Ajuda";
    default:
      return "Configurações";
  }
};
export const NAV_GROUPS: NavGroup[] = AREAS.map((area) => ({
  title: area,
  icon: <LayoutDashboard className="w-4 h-4" />,
  items: gruposAntigos.flatMap((g) =>
    g.items.filter((it) => areaDoItem(g.title, it.href) === area),
  ),
})).filter((g) => g.items.length > 0);

const groups = NAV_GROUPS;

const TITULOS: Record<string, string> = {
  OPERAÇÃO: "Operação",
  "CLIENTES & RELACIONAMENTO": "Clientes e relacionamento",
  "PRODUTOS & ESTOQUE": "Produtos e estoque",
  FINANCEIRO: "Financeiro",
  "RH & PESSOAS": "RH e pessoas",
  "IA & ASSISTENTES": "IA e assistentes",
  SUPORTE: "Suporte",
  CONFIGURAÇÕES: "Configurações",
};
const tituloGrupo = (t: string) => TITULOS[t] ?? t;

interface AppSidebarProps {
  onNavigate?: () => void;
}

export function AppSidebar({ onNavigate }: AppSidebarProps = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const { role } = useMyRole();
  const [openGroup, setOpenGroup] = React.useState<string | null>(
    () =>
      groups.find(
        (g) =>
          !AREAS_FIXAS.includes(g.title) &&
          g.items.some(
            (it) => location.pathname === it.href || location.pathname.startsWith(it.href + "/"),
          ),
      )?.title ?? null,
  );

  // Filtra itens por papel — rota sem recurso mapeado fica visível para todos.
  // Admin vê tudo; RLS ainda é a barreira real (permissions.ts é só UX).
  const visibleGroups = React.useMemo(() => {
    if (!role || role === "admin") return groups;
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter((it) => {
          const resource = resourceForPath(it.href);
          return resource === null || can(role, resource);
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [role]);

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/login", replace: true });
  };

  return (
    <div className="flex flex-col h-screen w-[17rem] max-w-[85vw] bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800 transition-all">
      {/* Close button (mobile) */}
      {onNavigate && (
        <div className="lg:hidden flex justify-end px-2 pt-2">
          <button
            onClick={onNavigate}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Header & Loja Selector */}
      <LojaSelector />

      <Separator className="opacity-50 mt-2" />

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-3">
        {(() => {
          const fixas = visibleGroups.filter((g) => AREAS_FIXAS.includes(g.title));
          const demais = visibleGroups.filter((g) => !AREAS_FIXAS.includes(g.title));
          const renderItem = (item: NavItem) => (
            <Link
              key={item.href}
              to={item.href}
              onClick={() => onNavigate?.()}
              className={cn(
                "flex items-center justify-between gap-2 px-2.5 py-2 text-[13px] font-medium rounded-lg transition-colors",
                location.pathname === item.href
                  ? "bg-[#EEF3FF] dark:bg-blue-900/15 text-[#1A44B4] dark:text-blue-400 font-semibold"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60",
              )}
            >
              <div className="flex items-center gap-2.5">
                {item.icon}
                {item.title}
              </div>
              {item.badge && (
                <Badge
                  variant="secondary"
                  className="h-4 px-1.5 text-[10px] bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-none"
                >
                  {item.badge}
                </Badge>
              )}
            </Link>
          );
          return (
            <div className="space-y-3">
              {fixas.map((g) => (
                <div key={g.title} className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-xs font-semibold text-slate-500">
                    {tituloGrupo(g.title)}
                  </div>
                  {g.items.map(renderItem)}
                </div>
              ))}
              {demais.length > 0 && (
                <div className="space-y-0.5 border-t border-slate-200 dark:border-slate-800 pt-3">
                  {demais.map((group) => (
                    <Collapsible
                      key={group.title}
                      open={openGroup === group.title}
                      onOpenChange={() =>
                        setOpenGroup(openGroup === group.title ? null : group.title)
                      }
                    >
                      <CollapsibleTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors",
                            openGroup === group.title &&
                              "text-slate-900 dark:text-white font-semibold",
                          )}
                        >
                          {tituloGrupo(group.title)}
                          <ChevronDown
                            className={cn(
                              "w-3.5 h-3.5 text-slate-500 transition-transform",
                              openGroup === group.title && "rotate-180",
                            )}
                          />
                        </button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-0.5 pt-0.5 pb-1 ml-2.5 pl-2 border-l border-slate-200 dark:border-slate-800">
                        {group.items.map(renderItem)}
                      </CollapsibleContent>
                    </Collapsible>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 mb-4">
          <Avatar className="w-9 h-9">
            <AvatarImage src="" />
            <AvatarFallback className="bg-blue-50 text-blue-700 font-semibold">
              {user?.email?.charAt(0).toUpperCase() ?? "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold dark:text-white truncate">
              {user?.email ?? "Usuário"}
            </span>
            <span className="text-xs text-slate-500">Proprietário</span>
          </div>
        </div>
        <div className="flex items-center justify-end">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-slate-500 hover:text-red-500 gap-2">
                <LogOut className="w-4 h-4" />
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
