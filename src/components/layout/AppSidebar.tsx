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
  Moon,
  Sun,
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
  HardDrive
} from "lucide-react";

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
import { CommandPalette, type PaletteItem } from "./CommandPalette";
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
    icon: <LayoutDashboard className="w-4 h-4" />,
    defaultOpen: true,
    items: [
      { title: "Dashboard", href: "/app", icon: <LayoutDashboard className="w-4 h-4" /> },
      { title: "PDV", href: "/app/pdv", icon: <ShoppingCart className="w-4 h-4" />, feature: "pdv" },
      { title: "Caixa / Z", href: "/app/caixa", icon: <Calculator className="w-4 h-4" /> },
      { title: "Atendimentos", href: "/app/atendimentos", icon: <MessageSquare className="w-4 h-4" /> },
      { title: "Malinha Fashion", href: "/app/malinhas", icon: <ShoppingBag className="w-4 h-4" />, feature: "malinha" },
      { title: "Histórico de Vendas", href: "/app/vendas", icon: <HistoryIcon className="w-4 h-4" /> },
    ]
  },
  {
    title: "CLIENTES & RELACIONAMENTO",
    icon: <Users className="w-4 h-4" />,
    items: [
      { title: "CRM", href: "/app/crm", icon: <Users className="w-4 h-4" /> },
      { title: "Funil (Kanban)", href: "/app/crm/funil", icon: <Users className="w-4 h-4" /> },
      { title: "Segmentos", href: "/app/crm/segmentos", icon: <Users className="w-4 h-4" /> },
      { title: "Score RFV + Previsões", href: "/app/crm/rfv", icon: <Sparkles className="w-4 h-4" /> },
      { title: "NPS", href: "/app/nps", icon: <Star className="w-4 h-4" /> },
      { title: "CSAT (pós-atendimento)", href: "/app/csat", icon: <Star className="w-4 h-4" /> },
      { title: "Catálogo Público", href: "/app/catalogo", icon: <ShoppingBag className="w-4 h-4" /> },
      { title: "Templates NPS", href: "/app/nps/templates", icon: <Star className="w-4 h-4" /> },
      { title: "Fidelidade", href: "/app/fidelidade", icon: <Gift className="w-4 h-4" /> },
      { title: "Campanhas", href: "/app/campanhas", icon: <Megaphone className="w-4 h-4" /> },
      { title: "Indicações", href: "/app/indicacoes", icon: <Share2 className="w-4 h-4" /> },
      { title: "Central de Alertas", href: "/app/alertas", icon: <Bell className="w-4 h-4" /> },
    ]
  },
  {
    title: "PRODUTOS & ESTOQUE",
    icon: <Package className="w-4 h-4" />,
    items: [
      { title: "Visão Geral", href: "/app/produtos", icon: <Package className="w-4 h-4" /> },
      { title: "Estoque Inteligente", href: "/app/estoque-inteligente", icon: <BrainCircuit className="w-4 h-4" />, feature: "estoque" },
      { title: "Lotes & Validade", href: "/app/estoque/lotes", icon: <Package className="w-4 h-4" /> },
      { title: "Compre Junto", href: "/app/upsell", icon: <Sparkles className="w-4 h-4" /> },
      { title: "Encomendas", href: "/app/encomendas", icon: <Truck className="w-4 h-4" /> },
      { title: "Trocas e Devoluções", href: "/app/trocas", icon: <RefreshCcw className="w-4 h-4" /> },
      { title: "Conferência", href: "/app/conferencia", icon: <Scan className="w-4 h-4" /> },
      { title: "Etiquetas", href: "/app/etiquetas", icon: <Tag className="w-4 h-4" /> },
      { title: "Transferências", href: "/app/estoque/transferencias", icon: <ArrowRightLeft className="w-4 h-4" />, feature: "multi_loja" },
      { title: "Auditoria (Bipagem Dupla)", href: "/app/estoque/auditoria", icon: <ShieldCheck className="w-4 h-4" /> },
    ]
  },

  {
    title: "FINANCEIRO",
    icon: <DollarSign className="w-4 h-4" />,
    items: [
      { title: "Painel", href: "/app/financeiro", icon: <LayoutDashboard className="w-4 h-4" /> },
      { title: "Contas a Receber", href: "/app/financeiro/contas-receber", icon: <FileText className="w-4 h-4" /> },
      { title: "Crediário", href: "/app/financeiro/crediario", icon: <CreditCard className="w-4 h-4" /> },
      { title: "Carteira do Cliente", href: "/app/financeiro/carteira", icon: <DollarSign className="w-4 h-4" /> },
      { title: "DRE & Fluxo", href: "/app/financeiro/dre", icon: <TrendingUp className="w-4 h-4" /> },
      { title: "Comissões", href: "/app/financeiro/comissoes", icon: <Award className="w-4 h-4" /> },
      { title: "Calendário Fiscal", href: "/app/fiscal/calendario", icon: <Calendar className="w-4 h-4" /> },
      { title: "Metas", href: "/app/metas", icon: <Target className="w-4 h-4" /> },
      { title: "Taxas", href: "/app/financeiro/taxas", icon: <Settings className="w-4 h-4" /> },
      { title: "Portal do Contador", href: "/app/portal-contador", icon: <Briefcase className="w-4 h-4" /> },
    ]
  },
  {
    title: "RH & PESSOAS",
    icon: <UsersRound className="w-4 h-4" />,
    items: [
      { title: "Funcionários", href: "/app/rh/funcionarios", icon: <UsersRound className="w-4 h-4" /> },
      { title: "Controle de Ponto", href: "/app/rh/ponto", icon: <Calendar className="w-4 h-4" /> },
      { title: "Férias", href: "/app/rh/ferias", icon: <Calendar className="w-4 h-4" /> },
      { title: "Advertências", href: "/app/rh/advertencias", icon: <ShieldCheck className="w-4 h-4" /> },
      { title: "Folha de Pagamento", href: "/app/rh/folha", icon: <DollarSign className="w-4 h-4" /> },
    ]
  },
  {
    title: "IA & ASSISTENTES",
    icon: <Sparkles className="w-4 h-4" />,
    items: [
      { title: "Lu Assistente (interno)", href: "/app/assistente", icon: <Sparkles className="w-4 h-4" /> },
      { title: "Lu-Bot WhatsApp", href: "/app/lubot", icon: <MessageSquare className="w-4 h-4" />, feature: "lubot_vendas_wpp" },
      { title: "Números WhatsApp", href: "/app/lubot/numeros", icon: <MessageSquare className="w-4 h-4" />, feature: "lubot_vendas_wpp" },
      { title: "Consumo de IA", href: "/app/admin/consumo-ia", icon: <Sparkles className="w-4 h-4" />, feature: "lubot_vendas_wpp" },
      { title: "Central IA", href: "/app/central-ia", icon: <Sparkles className="w-4 h-4" />, feature: "central_ia" },
    ]
  },
  {
    title: "SUPORTE",
    icon: <LifeBuoy className="w-4 h-4" />,
    defaultOpen: true,
    items: [
      { title: "Central de Ajuda", href: "/app/central-ajuda", icon: <LifeBuoy className="w-4 h-4" /> },
      { title: "Abrir Chamado", href: "/app/chamados/novo", icon: <MessageSquare className="w-4 h-4" /> },
    ]
  },
  {
    title: "ADMINISTRAÇÃO",
    icon: <Settings className="w-4 h-4" />,
    items: [
      { title: "Equipe", href: "/app/equipe", icon: <ShieldCheck className="w-4 h-4" /> },
      { title: "Lojas", href: "/app/configuracoes/lojas", icon: <Store className="w-4 h-4" />, feature: "multi_loja" },
      { title: "Importação", href: "/app/importacao", icon: <Database className="w-4 h-4" /> },
      { title: "Limites de Desconto", href: "/app/configuracoes/descontos", icon: <Settings className="w-4 h-4" /> },
      { title: "Onboarding Analytics", href: "/app/admin/onboarding", icon: <TrendingUp className="w-4 h-4" /> },
      { title: "Backups", href: "/app/backups", icon: <HardDrive className="w-4 h-4" /> },
      { title: "LGPD & Privacidade", href: "/app/configuracoes/lgpd", icon: <Lock className="w-4 h-4" /> },
      { title: "Configurações", href: "/app/configuracoes", icon: <Settings className="w-4 h-4" /> },
      { title: "Cancelar Assinatura", href: "/app/configuracoes/cancelamento", icon: <Settings className="w-4 h-4" /> },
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


  const paletteItems: PaletteItem[] = React.useMemo(
    () =>
      groups.flatMap((g) =>
        g.items.map((it) => ({
          title: it.title,
          href: it.href,
          group: g.title,
          icon: it.icon,
        }))
      ),
    []
  );

  return (
    <div className="flex flex-col h-screen w-64 bg-sidebar border-r border-sidebar-border transition-all">
      {/* Header & Loja Selector */}
      <LojaSelector />

      <div className="px-3 pt-3">
        <CommandPalette items={paletteItems} />
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-2 py-4">
        <div className="space-y-1">
          {groups.map((group) => {
            const isOpen = openGroup === group.title;
            return (
              <Collapsible
                key={group.title}
                open={isOpen}
                onOpenChange={() => setOpenGroup(isOpen ? null : group.title)}
              >
                <CollapsibleTrigger asChild>
                  <button
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 rounded-md text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:bg-sidebar-accent hover:text-foreground transition-colors",
                      isOpen && "text-foreground"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="opacity-60 [&_svg]:size-3.5">{group.icon}</span>
                      {group.title}
                    </span>
                    <ChevronDown className={cn("w-3.5 h-3.5 transition-transform opacity-60", isOpen && "rotate-180")} />
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-1 pb-2">
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const active = location.pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          to={item.href}
                          className={cn(
                            "relative flex items-center justify-between pl-9 pr-3 py-2 text-sm rounded-md transition-colors",
                            active
                              ? "bg-sidebar-accent text-foreground font-medium"
                              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground"
                          )}
                        >
                          {active && (
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-0.5 rounded-full bg-primary" />
                          )}
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className={cn("[&_svg]:size-4", active ? "text-primary" : "text-muted-foreground")}>
                              {item.icon}
                            </span>
                            <span className="truncate">{item.title}</span>
                          </span>
                          {item.badge && (
                            <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-medium bg-muted text-muted-foreground border-none">
                              {item.badge}
                            </Badge>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            );
          })}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="w-8 h-8">
            <AvatarImage src="" />
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
              {user?.email?.charAt(0).toUpperCase() ?? "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium text-foreground truncate">
              {user?.email ?? "Usuário"}
            </span>
            <span className="text-[11px] text-muted-foreground">Proprietário</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
            <Moon className="w-4 h-4" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-muted-foreground hover:text-destructive gap-2"
              >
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
                <AlertDialogAction onClick={handleSignOut} className="bg-destructive hover:bg-destructive/90">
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
