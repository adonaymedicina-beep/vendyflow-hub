/**
 * VENDY360-DOC — Catálogo do Command Palette
 * Arquivo: src/lib/command-palette-items.ts
 *
 * Lista fixa das páginas do /app usadas pelo CommandPalette (Ctrl+K).
 * Alterou/renomeou uma rota? Atualize aqui também.
 */

import type { PaletteItem } from "@/components/layout/CommandPalette";

export const PALETTE_ITEMS: PaletteItem[] = [
  // Início
  { title: "Dashboard", href: "/app", group: "Início" },
  { title: "Alertas", href: "/app/alertas", group: "Início" },
  { title: "Assistente (Lu)", href: "/app/assistente", group: "Início" },
  { title: "Central de Ajuda", href: "/app/central-ajuda", group: "Início" },
  { title: "Abrir chamado", href: "/app/chamados/novo", group: "Início" },

  // Vendas
  { title: "PDV", href: "/app/pdv", group: "Vendas" },
  { title: "Caixa", href: "/app/caixa", group: "Vendas" },
  { title: "Ofertas do PDV", href: "/app/ofertas-pdv", group: "Vendas" },
  { title: "Vendas", href: "/app/vendas", group: "Vendas" },
  { title: "Trocas e devoluções", href: "/app/trocas", group: "Vendas" },
  { title: "Encomendas", href: "/app/encomendas", group: "Vendas" },
  { title: "Malinhas", href: "/app/malinhas", group: "Vendas" },
  { title: "Conferência", href: "/app/conferencia", group: "Vendas" },

  // Catálogo
  { title: "Produtos", href: "/app/produtos", group: "Catálogo" },
  { title: "Etiquetas", href: "/app/etiquetas", group: "Catálogo" },
  { title: "Importação", href: "/app/importacao", group: "Catálogo" },

  // Estoque
  { title: "Estoque inteligente", href: "/app/estoque-inteligente", group: "Estoque" },
  { title: "Auditoria de estoque", href: "/app/estoque/auditoria", group: "Estoque" },
  { title: "Lotes", href: "/app/estoque/lotes", group: "Estoque" },
  { title: "Histórico de estoque", href: "/app/estoque/historico", group: "Estoque" },
  { title: "Transferências", href: "/app/estoque/transferencias", group: "Estoque" },
  { title: "Compras", href: "/app/compras", group: "Estoque" },

  // Clientes / CRM
  { title: "Clientes", href: "/app/crm", group: "CRM" },
  { title: "Funil de vendas", href: "/app/crm/funil", group: "CRM" },
  { title: "Segmentos", href: "/app/crm/segmentos", group: "CRM" },
  { title: "Histórico do cliente", href: "/app/crm/historico", group: "CRM" },
  { title: "Fidelidade", href: "/app/fidelidade", group: "CRM" },
  { title: "Hoje", href: "/app/hoje", group: "Operação" },
  { title: "Inteligência de negócio", href: "/app/inteligencia", group: "Operação" },
  { title: "Ranking e bônus", href: "/app/ranking", group: "Operação" },
  { title: "Reservas", href: "/app/reservas", group: "Estoque" },
  { title: "Lista de espera", href: "/app/lista-espera", group: "Estoque" },
  { title: "Cupons", href: "/app/cupons", group: "CRM" },
  { title: "Campanhas", href: "/app/campanhas", group: "CRM" },
  { title: "Indicações", href: "/app/indicacoes", group: "CRM" },
  { title: "NPS", href: "/app/nps", group: "CRM" },
  { title: "CSAT", href: "/app/csat", group: "CRM" },
  { title: "Upsell", href: "/app/upsell", group: "CRM" },
  { title: "Automações", href: "/app/automacoes", group: "CRM" },

  // Financeiro
  { title: "Financeiro (visão)", href: "/app/financeiro", group: "Financeiro" },
  { title: "Carteira", href: "/app/financeiro/carteira", group: "Financeiro" },
  { title: "Contas a receber", href: "/app/financeiro/contas-receber", group: "Financeiro" },
  { title: "Crediário", href: "/app/financeiro/crediario", group: "Financeiro" },
  { title: "Recebimentos", href: "/app/financeiro/recebimentos", group: "Financeiro" },
  { title: "Comissões", href: "/app/financeiro/comissoes", group: "Financeiro" },
  { title: "Custos", href: "/app/financeiro/custos", group: "Financeiro" },
  { title: "Taxas de maquininhas", href: "/app/financeiro/taxas", group: "Financeiro" },
  { title: "DRE", href: "/app/financeiro/dre", group: "Financeiro" },

  // Fiscal
  { title: "Notas fiscais", href: "/app/fiscal/notas", group: "Fiscal" },
  { title: "Calendário fiscal", href: "/app/fiscal/calendario", group: "Fiscal" },

  // RH
  { title: "RH — Painel", href: "/app/rh", group: "RH" },
  { title: "Funcionários", href: "/app/rh/funcionarios", group: "RH" },
  { title: "Ponto", href: "/app/rh/ponto", group: "RH" },
  { title: "Terminal de ponto", href: "/app/rh/ponto/terminal", group: "RH" },
  { title: "Escala de trabalho", href: "/app/rh/escala", group: "RH" },
  { title: "Férias", href: "/app/rh/ferias", group: "RH" },
  { title: "Folha de pagamento", href: "/app/rh/folha", group: "RH" },
  { title: "Advertências", href: "/app/rh/advertencias", group: "RH" },
  { title: "Jornada", href: "/app/rh/jornada", group: "RH" },

  // LuBot / WhatsApp
  { title: "LuBot", href: "/app/lubot", group: "LuBot" },
  { title: "Números do LuBot", href: "/app/lubot/numeros", group: "LuBot" },

  // Equipe
  { title: "Equipe", href: "/app/equipe", group: "Equipe" },
  { title: "Portal do contador", href: "/app/portal-contador", group: "Equipe" },

  // Configurações
  { title: "Configurações", href: "/app/configuracoes", group: "Configurações" },
  { title: "Lojas", href: "/app/configuracoes/lojas", group: "Configurações" },
  { title: "Fiscal (config)", href: "/app/configuracoes/fiscal", group: "Configurações" },
  { title: "Descontos por papel", href: "/app/configuracoes/descontos", group: "Configurações" },
  { title: "Assistente (config)", href: "/app/configuracoes/assistente", group: "Configurações" },
  { title: "Cancelamento", href: "/app/configuracoes/cancelamento", group: "Configurações" },
  { title: "Backups", href: "/app/backups", group: "Configurações" },
  { title: "Consumo de IA", href: "/app/admin/consumo-ia", group: "Configurações" },
];
