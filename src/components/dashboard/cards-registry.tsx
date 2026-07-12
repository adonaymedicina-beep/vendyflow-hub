/**
 * VENDY360-DOC — Registry de Cards do Dashboard
 * Arquivo: src/components/dashboard/cards-registry.tsx
 *
 * Catálogo de 16 KPIs disponíveis (Vendas, Clientes, Estoque, Financeiro).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import {
  DollarSign,
  Tag,
  Users,
  Star,
  ShoppingBag,
  UserPlus,
  RefreshCw,
  Smile,
  Cake,
  AlertTriangle,
  PackageX,
  Wallet,
  ArrowDownCircle,
  ArrowUpCircle,
  AlertOctagon,
  Receipt,
} from "lucide-react";
import type { ReactNode } from "react";

export type CardKey =
  | "faturamento_hoje"
  | "ticket_medio"
  | "clientes_atendidos"
  | "nps_mensal"
  | "numero_vendas"
  | "novos_clientes"
  | "taxa_retorno"
  | "csat"
  | "clientes_aniversario"
  | "estoque_critico"
  | "sem_movimento"
  | "saldo_caixa"
  | "contas_receber"
  | "contas_pagar"
  | "inadimplencia"
  | "despesas";

export type CardSection = "Vendas" | "Clientes" | "Estoque" | "Financeiro";

export interface CardDef {
  key: CardKey;
  label: string;
  section: CardSection;
  icon: ReactNode;
  iconBg: string;
  iconStroke: string;
  isDefault?: boolean;
}

export const DEFAULT_CARDS: CardKey[] = [
  "faturamento_hoje",
  "ticket_medio",
  "clientes_atendidos",
  "nps_mensal",
];

export const MAX_CARDS = 8;

export const CARDS_REGISTRY: CardDef[] = [
  // Padrão
  {
    key: "faturamento_hoje",
    label: "Faturamento hoje",
    section: "Vendas",
    icon: <DollarSign className="h-4 w-4" />,
    iconBg: "#DBEAFE",
    iconStroke: "#1D4ED8",
    isDefault: true,
  },
  {
    key: "ticket_medio",
    label: "Ticket médio",
    section: "Vendas",
    icon: <Tag className="h-4 w-4" />,
    iconBg: "#EDE9FE",
    iconStroke: "#7C3AED",
    isDefault: true,
  },
  {
    key: "clientes_atendidos",
    label: "Clientes atendidos",
    section: "Clientes",
    icon: <Users className="h-4 w-4" />,
    iconBg: "#CCFBF1",
    iconStroke: "#0D9488",
    isDefault: true,
  },
  {
    key: "nps_mensal",
    label: "NPS (Mensal)",
    section: "Clientes",
    icon: <Star className="h-4 w-4" />,
    iconBg: "#FEF3C7",
    iconStroke: "#D97706",
    isDefault: true,
  },
  // Adicionais — Vendas
  {
    key: "numero_vendas",
    label: "Número de vendas",
    section: "Vendas",
    icon: <ShoppingBag className="h-4 w-4" />,
    iconBg: "#DBEAFE",
    iconStroke: "#1D4ED8",
  },
  // Clientes
  {
    key: "novos_clientes",
    label: "Novos clientes cadastrados",
    section: "Clientes",
    icon: <UserPlus className="h-4 w-4" />,
    iconBg: "#DCFCE7",
    iconStroke: "#16A34A",
  },
  {
    key: "taxa_retorno",
    label: "Taxa de retorno",
    section: "Clientes",
    icon: <RefreshCw className="h-4 w-4" />,
    iconBg: "#E0E7FF",
    iconStroke: "#4F3EF5",
  },
  {
    key: "csat",
    label: "CSAT",
    section: "Clientes",
    icon: <Smile className="h-4 w-4" />,
    iconBg: "#FEF3C7",
    iconStroke: "#D97706",
  },
  {
    key: "clientes_aniversario",
    label: "Aniversariantes da semana",
    section: "Clientes",
    icon: <Cake className="h-4 w-4" />,
    iconBg: "#FCE7F3",
    iconStroke: "#DB2777",
  },
  // Estoque
  {
    key: "estoque_critico",
    label: "Produtos com estoque crítico",
    section: "Estoque",
    icon: <AlertTriangle className="h-4 w-4" />,
    iconBg: "#FEE2E2",
    iconStroke: "#DC2626",
  },
  {
    key: "sem_movimento",
    label: "Itens sem movimento (30d)",
    section: "Estoque",
    icon: <PackageX className="h-4 w-4" />,
    iconBg: "#F3F4F6",
    iconStroke: "#6B7280",
  },
  // Financeiro
  {
    key: "saldo_caixa",
    label: "Saldo atual do caixa",
    section: "Financeiro",
    icon: <Wallet className="h-4 w-4" />,
    iconBg: "#DCFCE7",
    iconStroke: "#16A34A",
  },
  {
    key: "contas_receber",
    label: "Contas a receber (7d)",
    section: "Financeiro",
    icon: <ArrowDownCircle className="h-4 w-4" />,
    iconBg: "#DBEAFE",
    iconStroke: "#1D4ED8",
  },
  {
    key: "contas_pagar",
    label: "Contas a pagar (7d)",
    section: "Financeiro",
    icon: <ArrowUpCircle className="h-4 w-4" />,
    iconBg: "#FEF3C7",
    iconStroke: "#D97706",
  },
  {
    key: "inadimplencia",
    label: "Inadimplência (em aberto)",
    section: "Financeiro",
    icon: <AlertOctagon className="h-4 w-4" />,
    iconBg: "#FEE2E2",
    iconStroke: "#DC2626",
  },
  {
    key: "despesas",
    label: "Despesas",
    section: "Financeiro",
    icon: <Receipt className="h-4 w-4" />,
    iconBg: "#F3F4F6",
    iconStroke: "#6B7280",
  },
];

export const CARDS_MAP: Record<CardKey, CardDef> = CARDS_REGISTRY.reduce(
  (acc, c) => ({ ...acc, [c.key]: c }),
  {} as Record<CardKey, CardDef>,
);
