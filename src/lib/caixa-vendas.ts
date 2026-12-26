/** Resumo das vendas de um caixa/dia: clientes que compraram, ticket, totais por forma de pagamento. */

export type PagamentoCaixa = {
  forma_pagamento: string;
  valor: number;
  parcelas?: number | null;
  status?: string | null;
};

export type ItemCaixa = {
  quantidade: number;
  total?: number | null;
  produtos?: { nome?: string | null } | null;
  produto_variantes?: { tamanho?: string | null; cor?: string | null } | null;
};

export type VendaCaixa = {
  id: string;
  total: number;
  subtotal?: number | null;
  desconto?: number | null;
  status: string;
  created_at: string;
  cliente_id: string | null;
  vendedor_id?: string | null;
  clientes?: { nome?: string | null; created_at?: string | null } | null;
  itens_venda?: ItemCaixa[] | null;
  pagamentos_venda?: PagamentoCaixa[] | null;
};

export type ResumoCaixa = {
  qtd: number;
  canceladas: number;
  total: number;
  ticket: number;
  clientesDistintas: number;
  clientesNovas: number;
  semCliente: number;
  porForma: { forma: string; valor: number }[];
};

const FORMAS: Record<string, string> = {
  dinheiro: "Dinheiro",
  cash: "Dinheiro",
  pix: "Pix",
  cartao: "Cartão",
  cartão: "Cartão",
  credito: "Cartão de crédito",
  crédito: "Cartão de crédito",
  cartao_credito: "Cartão de crédito",
  debito: "Cartão de débito",
  débito: "Cartão de débito",
  cartao_debito: "Cartão de débito",
  crediario: "Crediário",
  credito_cliente: "Crédito da cliente",
  vale: "Vale",
};

export function rotuloForma(f: string | null | undefined): string {
  const k = String(f ?? "")
    .trim()
    .toLowerCase();
  if (!k) return "Outros";
  return FORMAS[k] ?? k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

const diaLocal = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

/** Vendas canceladas não entram nos totais; cliente "nova" = cadastrada no mesmo dia da compra. */
export function resumirVendas(vendas: VendaCaixa[]): ResumoCaixa {
  const ativas = vendas.filter((v) => v.status !== "cancelada");
  const total = ativas.reduce((s, v) => s + (v.total || 0), 0);
  const distintas = new Set<string>();
  const novas = new Set<string>();
  let semCliente = 0;
  const forma = new Map<string, number>();
  for (const v of ativas) {
    if (v.cliente_id) {
      distintas.add(v.cliente_id);
      const cad = v.clientes?.created_at;
      if (cad && diaLocal(cad) === diaLocal(v.created_at)) novas.add(v.cliente_id);
    } else {
      semCliente += 1;
    }
    for (const p of v.pagamentos_venda ?? []) {
      if (p.status === "cancelado") continue;
      const r = rotuloForma(p.forma_pagamento);
      forma.set(r, (forma.get(r) ?? 0) + (p.valor || 0));
    }
  }
  return {
    qtd: ativas.length,
    canceladas: vendas.length - ativas.length,
    total,
    ticket: ativas.length ? Math.round(total / ativas.length) : 0,
    clientesDistintas: distintas.size,
    clientesNovas: novas.size,
    semCliente,
    porForma: [...forma.entries()]
      .map(([f, valor]) => ({ forma: f, valor }))
      .sort((a, b) => b.valor - a.valor),
  };
}

/** "2× Vestido midi (M · Azul), 1× Blazer" */
export function descreverItens(itens: ItemCaixa[] | null | undefined): string {
  return (itens ?? [])
    .map((i) => {
      const det = [i.produto_variantes?.tamanho, i.produto_variantes?.cor]
        .filter(Boolean)
        .join(" · ");
      return `${i.quantidade}× ${i.produtos?.nome ?? "Produto"}${det ? ` (${det})` : ""}`;
    })
    .join(", ");
}

export function descreverPagamentos(
  pgs: PagamentoCaixa[] | null | undefined,
  fmt: (cents: number) => string,
): string {
  return (pgs ?? [])
    .filter((p) => p.status !== "cancelado")
    .map(
      (p) =>
        `${rotuloForma(p.forma_pagamento)}${(p.parcelas ?? 1) > 1 ? ` em ${p.parcelas}x` : ""} ${fmt(p.valor || 0)}`,
    )
    .join(" · ");
}
