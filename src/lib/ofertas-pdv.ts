/**
 * Ofertas do PDV (upsell): desconto liberado quando a compra chega a um valor
 * ou a uma quantidade de peças. O desconto entra como desconto POR ITEM (percentual),
 * nunca deixa o preço líquido abaixo do custo + piso de margem, e só vale depois
 * que a vendedora aceita a oferta com um toque.
 *
 * Valores em CENTAVOS (mesmo padrão do PDV).
 */

export interface OfertaPdv {
  id: string;
  tipo: "valor" | "quantidade";
  nome: string;
  valor_minimo: number | null;
  qtd_minima: number | null;
  desconto_percent: number;
  margem_piso_percent: number;
}

export interface ItemCarrinho {
  produto_id: string;
  variante_id: string;
  preco_unitario: number;
  quantidade: number;
  desconto_tipo?: string;
  desconto_valor?: number;
  oferta_id?: string | null;
  [k: string]: unknown;
}

/** custo unitário (centavos) por produto_id; ausente = custo desconhecido. */
export type Custos = Record<string, number | undefined>;

/** Maior % de desconto que mantém o preço líquido ≥ custo × (1 + piso). 0 se o custo é desconhecido. */
export function descontoMaximoSeguro(preco: number, custo: number | undefined, pisoPct: number) {
  if (!custo || custo <= 0 || preco <= 0) return 0;
  const m = 1 - (custo * (1 + pisoPct / 100)) / preco;
  return Math.max(0, Math.floor(m * 10000) / 100);
}

const bruto = (cart: ItemCarrinho[]) =>
  cart.reduce((s, i) => s + i.preco_unitario * i.quantidade, 0);
const pecas = (cart: ItemCarrinho[]) => cart.reduce((s, i) => s + i.quantidade, 0);

/** Percentual de desconto por linha que a oferta pede para o carrinho atual (0 = sem desconto). */
export function descontoAlvo(of: OfertaPdv, cart: ItemCarrinho[], custos: Custos): number[] {
  const alvo = cart.map(() => 0);
  if (cart.length === 0) return alvo;
  if (of.tipo === "valor") {
    if (bruto(cart) < (of.valor_minimo ?? Infinity)) return alvo;
    cart.forEach((i, k) => {
      alvo[k] = Math.min(
        of.desconto_percent,
        descontoMaximoSeguro(i.preco_unitario, custos[i.produto_id], of.margem_piso_percent),
      );
    });
    return alvo;
  }
  // quantidade: a cada N peças, a mais barata recebe o desconto
  const n = of.qtd_minima ?? Infinity;
  let premiadas = Math.floor(pecas(cart) / n);
  if (premiadas <= 0) return alvo;
  const ordem = cart
    .map((_, k) => k)
    .sort((a, b) => cart[a].preco_unitario - cart[b].preco_unitario);
  for (const k of ordem) {
    if (premiadas <= 0) break;
    const u = Math.min(premiadas, cart[k].quantidade);
    premiadas -= u;
    const pctLinha = (of.desconto_percent * u) / cart[k].quantidade;
    const seguro = descontoMaximoSeguro(
      cart[k].preco_unitario,
      custos[cart[k].produto_id],
      of.margem_piso_percent,
    );
    alvo[k] = Math.min(Math.round(pctLinha * 100) / 100, seguro);
  }
  return alvo;
}

export type EstadoOferta = "faltam" | "liberada" | "aplicada" | "indisponivel";

export interface StatusOferta {
  oferta: OfertaPdv;
  estado: EstadoOferta;
  /** centavos que faltam (tipo valor) ou peças que faltam (tipo quantidade). */
  falta: number;
}

/** Situação de cada oferta ativa para o carrinho atual. Só mostra "faltam" quando está perto. */
export function avaliarOfertas(
  ofertas: OfertaPdv[],
  cart: ItemCarrinho[],
  custos: Custos,
  aceitas: ReadonlySet<string>,
): StatusOferta[] {
  if (cart.length === 0) return [];
  const out: StatusOferta[] = [];
  for (const of of ofertas) {
    if (of.tipo === "valor") {
      const falta = (of.valor_minimo ?? 0) - bruto(cart);
      if (falta > 0) {
        out.push({ oferta: of, estado: "faltam", falta });
        continue;
      }
    } else {
      const falta = (of.qtd_minima ?? 0) - pecas(cart);
      if (falta > 0) {
        if (falta <= 1) out.push({ oferta: of, estado: "faltam", falta });
        continue;
      }
    }
    const alvo = descontoAlvo(of, cart, custos);
    if (!alvo.some((a) => a > 0)) {
      out.push({ oferta: of, estado: "indisponivel", falta: 0 });
    } else {
      out.push({ oferta: of, estado: aceitas.has(of.id) ? "aplicada" : "liberada", falta: 0 });
    }
  }
  return out;
}

/**
 * Recalcula os descontos de oferta do carrinho: tira os antigos e reaplica só as ofertas aceitas
 * que ainda valem. Devolve o MESMO array se nada mudou (evita laço de atualização).
 */
export function aplicarOfertasAceitas(
  ofertas: OfertaPdv[],
  cart: ItemCarrinho[],
  custos: Custos,
  aceitas: ReadonlySet<string>,
): ItemCarrinho[] {
  // base: sem descontos vindos de oferta
  const base = cart.map((i) =>
    i.oferta_id ? { ...i, desconto_tipo: "percent", desconto_valor: 0, oferta_id: null } : i,
  );
  const novo = base.map((i) => ({ ...i }));
  for (const of of ofertas) {
    if (!aceitas.has(of.id)) continue;
    const alvo = descontoAlvo(of, base, custos);
    alvo.forEach((pct, k) => {
      const atual = novo[k];
      const jaManual = atual.desconto_tipo === "reais" && (atual.desconto_valor ?? 0) > 0;
      if (pct > 0 && !jaManual && pct > (atual.desconto_valor ?? 0)) {
        novo[k] = { ...atual, desconto_tipo: "percent", desconto_valor: pct, oferta_id: of.id };
      }
    });
  }
  const igual = novo.every(
    (i, k) =>
      (i.desconto_valor ?? 0) === (cart[k].desconto_valor ?? 0) &&
      (i.desconto_tipo ?? "percent") === (cart[k].desconto_tipo ?? "percent") &&
      (i.oferta_id ?? null) === (cart[k].oferta_id ?? null),
  );
  return igual ? cart : novo;
}

export interface ProdutoSug {
  id: string;
  categoria?: string | null;
  preco_venda: number;
  estoque: number;
  [k: string]: unknown;
}

/** Produtos que mais saem junto com os do carrinho (coMap: produto → produto → vezes). */
export function sugerirCombinam(
  cartProdutoIds: string[],
  coMap: Record<string, Record<string, number>>,
  candidatos: ProdutoSug[],
  max = 3,
): ProdutoSug[] {
  const noCart = new Set(cartProdutoIds);
  const pontos: Record<string, number> = {};
  for (const pid of cartProdutoIds) {
    for (const [outro, n] of Object.entries(coMap[pid] ?? {})) {
      if (!noCart.has(outro)) pontos[outro] = (pontos[outro] ?? 0) + n;
    }
  }
  return candidatos
    .filter((c) => !noCart.has(c.id) && c.estoque > 0 && (pontos[c.id] ?? 0) > 0)
    .sort((a, b) => pontos[b.id] - pontos[a.id])
    .slice(0, max);
}

/** Peças que ajudam a completar o valor que falta: preço entre a falta e o dobro dela. */
export function sugerirParaCompletar(
  faltaCents: number,
  cartProdutoIds: string[],
  candidatos: ProdutoSug[],
  max = 3,
): ProdutoSug[] {
  const noCart = new Set(cartProdutoIds);
  return candidatos
    .filter(
      (c) =>
        !noCart.has(c.id) &&
        c.estoque > 0 &&
        c.preco_venda >= faltaCents &&
        c.preco_venda <= faltaCents * 2,
    )
    .sort((a, b) => a.preco_venda - b.preco_venda)
    .slice(0, max);
}
