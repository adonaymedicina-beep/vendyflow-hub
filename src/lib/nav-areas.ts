/**
 * Navegação do sistema: 8 áreas + Configurações e Ajuda (igual ao protótipo 2.0).
 * Cada aba aponta para uma rota que já existe; nada de função some do menu.
 */
export interface NavTab {
  titulo: string;
  href: string;
  /** Outras rotas que pertencem a esta aba (telas abertas a partir dela). */
  tambem?: string[];
}
export interface NavArea {
  nome: string;
  icone:
    | "hoje"
    | "vender"
    | "produtos"
    | "clientes"
    | "dinheiro"
    | "equipe"
    | "lu"
    | "analises"
    | "config"
    | "ajuda";
  tabs: NavTab[];
}

export const NAV_AREAS: NavArea[] = [
  {
    nome: "Hoje",
    icone: "hoje",
    tabs: [
      { titulo: "Hoje", href: "/app/hoje" },
      { titulo: "Alertas", href: "/app/alertas" },
    ],
  },
  {
    nome: "Vender",
    icone: "vender",
    tabs: [
      { titulo: "PDV", href: "/app/pdv" },
      { titulo: "Caixa", href: "/app/caixa" },
      { titulo: "Histórico de vendas", href: "/app/vendas" },
      {
        titulo: "Pedidos e separações",
        href: "/app/encomendas",
        tambem: ["/app/reservas", "/app/malinhas"],
      },
      { titulo: "Trocas e devoluções", href: "/app/trocas" },
    ],
  },
  {
    nome: "Produtos e estoque",
    icone: "produtos",
    tabs: [
      { titulo: "Catálogo", href: "/app/produtos" },
      { titulo: "Compras", href: "/app/compras" },
      { titulo: "Contagem", href: "/app/conferencia" },
      { titulo: "Lotes", href: "/app/estoque/lotes" },
      { titulo: "Transferências", href: "/app/estoque/transferencias" },
      { titulo: "Histórico", href: "/app/estoque/historico" },
      { titulo: "Etiquetas", href: "/app/etiquetas" },
      { titulo: "Reposição", href: "/app/estoque-inteligente" },
      { titulo: "Compre junto", href: "/app/upsell" },
      { titulo: "Lista de espera", href: "/app/lista-espera" },
      { titulo: "Auditoria", href: "/app/estoque/auditoria" },
    ],
  },
  {
    nome: "Clientes",
    icone: "clientes",
    tabs: [
      { titulo: "Visão", href: "/app/crm" },
      { titulo: "Histórico", href: "/app/crm/historico" },
      { titulo: "Funil", href: "/app/crm/funil" },
      { titulo: "Segmentos", href: "/app/crm/segmentos" },
      { titulo: "Recompensas", href: "/app/fidelidade" },
      { titulo: "Cupons", href: "/app/cupons" },
      { titulo: "Indicações", href: "/app/indicacoes" },
      { titulo: "Mensagens", href: "/app/automacoes" },
      { titulo: "Campanhas", href: "/app/campanhas" },
      { titulo: "Satisfação", href: "/app/nps" },
      { titulo: "Pós-atendimento", href: "/app/csat" },
    ],
  },
  {
    nome: "Dinheiro",
    icone: "dinheiro",
    tabs: [
      { titulo: "Painel", href: "/app/financeiro" },
      { titulo: "Recebimentos", href: "/app/financeiro/recebimentos" },
      { titulo: "Contas e crédito", href: "/app/financeiro/carteira" },
      { titulo: "DRE e fluxo", href: "/app/financeiro/dre" },
      { titulo: "Custos", href: "/app/financeiro/custos" },
      { titulo: "Taxas", href: "/app/financeiro/taxas" },
      { titulo: "Comissões", href: "/app/financeiro/comissoes" },
      { titulo: "Fiscal", href: "/app/fiscal/notas" },
      { titulo: "Calendário fiscal", href: "/app/fiscal/calendario" },
      { titulo: "Contador", href: "/app/portal-contador" },
    ],
  },
  {
    nome: "Equipe",
    icone: "equipe",
    tabs: [
      { titulo: "Funcionários", href: "/app/rh/funcionarios" },
      { titulo: "Escala", href: "/app/rh/escala" },
      { titulo: "Ponto", href: "/app/rh/ponto" },
      { titulo: "Férias", href: "/app/rh/ferias" },
      { titulo: "Advertências", href: "/app/rh/advertencias" },
      { titulo: "Folha", href: "/app/rh/folha" },
      { titulo: "Metas e bônus", href: "/app/metas" },
      { titulo: "Ranking", href: "/app/ranking" },
      { titulo: "Acessos", href: "/app/equipe" },
    ],
  },
  {
    nome: "Lu",
    icone: "lu",
    tabs: [
      { titulo: "Assistente", href: "/app/assistente" },
      { titulo: "Lu no WhatsApp", href: "/app/lubot" },
      { titulo: "Números", href: "/app/lubot/numeros" },
      { titulo: "Configurar", href: "/app/configuracoes/assistente" },
      { titulo: "Consumo", href: "/app/admin/consumo-ia" },
    ],
  },
  {
    nome: "Análises",
    icone: "analises",
    tabs: [
      { titulo: "Vendas", href: "/app" },
      { titulo: "Inteligência", href: "/app/inteligencia" },
    ],
  },
  {
    nome: "Configurações",
    icone: "config",
    tabs: [
      { titulo: "Loja", href: "/app/configuracoes" },
      { titulo: "Lojas", href: "/app/configuracoes/lojas" },
      { titulo: "Descontos", href: "/app/configuracoes/descontos" },
      { titulo: "Importação", href: "/app/importacao" },
      { titulo: "Backups", href: "/app/backups" },
      { titulo: "Assinatura", href: "/app/configuracoes/cancelamento" },
    ],
  },
  {
    nome: "Ajuda",
    icone: "ajuda",
    tabs: [
      { titulo: "Central de ajuda", href: "/app/central-ajuda" },
      { titulo: "Abrir chamado", href: "/app/chamados/novo" },
    ],
  },
];

/** A rota está dentro desse href? (/app só casa exato) */
export const rotaCasa = (path: string, href: string) =>
  href === "/app" ? path === "/app" : path === href || path.startsWith(href + "/");

/** Aba ativa: a de href mais específico que casa com a rota. */
export function abaAtiva(area: NavArea, path: string): NavTab | undefined {
  const casa = (t: NavTab) => [t.href, ...(t.tambem ?? [])].some((h) => rotaCasa(path, h));
  const diretas = area.tabs
    .filter((t) => rotaCasa(path, t.href))
    .sort((a, b) => b.href.length - a.href.length);
  return diretas[0] ?? area.tabs.find(casa);
}

/** Área da rota atual: a que tem a aba de href mais específico. */
export function areaDaRota(path: string): NavArea | undefined {
  let melhor: { area: NavArea; len: number } | undefined;
  for (const a of NAV_AREAS) {
    const t = abaAtiva(a, path);
    if (t && (!melhor || t.href.length > melhor.len)) melhor = { area: a, len: t.href.length };
  }
  return melhor?.area;
}
