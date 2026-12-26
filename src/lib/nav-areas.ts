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
        tambem: ["/app/reservas", "/app/malinhas", "/app/lista-espera"],
      },
      { titulo: "Trocas e devoluções", href: "/app/trocas" },
      { titulo: "Ofertas do PDV", href: "/app/ofertas-pdv" },
    ],
  },
  {
    nome: "Produtos e estoque",
    icone: "produtos",
    tabs: [
      { titulo: "Catálogo", href: "/app/produtos" },
      { titulo: "Vitrine online", href: "/app/produtos/vitrine" },
      { titulo: "Compras", href: "/app/compras" },
      { titulo: "Contagem", href: "/app/estoque/auditoria", tambem: ["/app/conferencia"] },
      { titulo: "Lotes", href: "/app/estoque/lotes" },
      { titulo: "Transferências", href: "/app/estoque/transferencias" },
      { titulo: "Histórico", href: "/app/estoque/historico" },
      { titulo: "Etiquetas", href: "/app/etiquetas" },
      { titulo: "Reposição", href: "/app/estoque-inteligente" },
      { titulo: "Compre junto", href: "/app/upsell" },
    ],
  },
  {
    nome: "Clientes",
    icone: "clientes",
    tabs: [
      { titulo: "Visão", href: "/app/crm" },
      { titulo: "Funil", href: "/app/crm/funil" },
      { titulo: "Segmentos", href: "/app/crm/segmentos" },
      {
        titulo: "Recompensas",
        href: "/app/fidelidade",
        tambem: ["/app/cupons", "/app/indicacoes"],
      },
      { titulo: "Mensagens", href: "/app/automacoes", tambem: ["/app/campanhas"] },
      { titulo: "Satisfação", href: "/app/nps", tambem: ["/app/csat"] },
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
      {
        titulo: "Custos e taxas",
        href: "/app/financeiro/custos",
        tambem: ["/app/financeiro/taxas", "/app/financeiro/comissoes"],
      },
      { titulo: "Metas e bônus", href: "/app/metas", tambem: ["/app/ranking"] },
      {
        titulo: "Fiscal",
        href: "/app/fiscal/notas",
        tambem: ["/app/fiscal/calendario", "/app/portal-contador"],
      },
    ],
  },
  {
    nome: "Equipe",
    icone: "equipe",
    tabs: [
      {
        titulo: "Funcionários",
        href: "/app/rh",
        tambem: ["/app/rh/funcionarios", "/app/rh/funcionario"],
      },
      { titulo: "Escala", href: "/app/rh/escala" },
      { titulo: "Ponto", href: "/app/rh/ponto" },
      { titulo: "Férias", href: "/app/rh/ferias" },
      { titulo: "Advertências", href: "/app/rh/advertencias" },
      { titulo: "Folha", href: "/app/rh/folha" },
      { titulo: "Acessos", href: "/app/equipe" },
    ],
  },
  {
    nome: "Lu",
    icone: "lu",
    tabs: [
      { titulo: "Assistente", href: "/app/assistente" },
      {
        titulo: "Lu no WhatsApp",
        href: "/app/lubot",
        tambem: ["/app/configuracoes/assistente"],
      },
      { titulo: "Consumo", href: "/app/admin/consumo-ia" },
    ],
  },
  {
    nome: "Análises",
    icone: "analises",
    tabs: [
      { titulo: "Vendas", href: "/app/inteligencia" },
      { titulo: "Clientes", href: "/app/analises/clientes" },
      { titulo: "Estoque", href: "/app/analises/estoque" },
      { titulo: "Previsão", href: "/app/analises/previsao" },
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
