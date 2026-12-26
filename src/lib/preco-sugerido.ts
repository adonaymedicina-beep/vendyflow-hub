/**
 * Preço de venda sugerido a partir do custo do produto, dos custos fixos,
 * da meta de vendas do mês, dos custos por venda (%) e do lucro desejado.
 *
 * preço = custo ÷ (1 − (fixos% + por venda% + lucro%))
 * onde fixos% = custos fixos do mês ÷ meta de vendas do mês.
 */

export interface EntradaPreco {
  /** Preço de compra do produto, em reais. */
  custo: number;
  /** Soma dos custos fixos do mês, em reais. */
  fixos: number;
  /** Meta de vendas do mês da loja, em reais. */
  meta: number;
  /** Soma dos custos por venda, em % (comissão, cartão, impostos, inadimplência). */
  variaveisPct: number;
  /** Lucro desejado, em %. */
  lucroPct: number;
}

export type ResultadoPreco =
  | { ok: false; motivo: "sem_custo" | "sem_meta" | "sem_fixos" | "percentuais_altos" }
  | {
      ok: true;
      fixosPct: number;
      somaPct: number;
      /** Meta realmente usada na conta (pode ser maior que a cadastrada). */
      metaUsada: number;
      /** true quando a meta cadastrada era baixa demais e a conta usou um mínimo viável. */
      metaAjustada: boolean;
      precoExato: number;
      preco: number;
      markup: number;
    };

/** Arredonda para cima até o próximo valor terminado em 9,90 (ex.: 154,00 → 159,90). */
export function arredondarVitrine(valor: number): number {
  if (valor <= 9.9) return 9.9;
  const dezenas = Math.ceil((valor - 9.9) / 10 - 1e-9);
  return Math.round((dezenas * 10 + 9.9) * 100) / 100;
}

/** Parte mínima do preço que precisa sobrar para o custo do produto (preço ≤ ~2,9× o custo). */
export const DIVISOR_MINIMO = 0.35;

export function calcularPrecoSugerido(e: EntradaPreco): ResultadoPreco {
  if (!(e.custo > 0)) return { ok: false, motivo: "sem_custo" };
  if (!(e.meta > 0)) return { ok: false, motivo: "sem_meta" };
  if (!(e.fixos > 0)) return { ok: false, motivo: "sem_fixos" };
  let metaUsada = e.meta;
  let metaAjustada = false;
  let fixosPct = (e.fixos / metaUsada) * 100;
  if (1 - (fixosPct + e.variaveisPct + e.lucroPct) / 100 < DIVISOR_MINIMO) {
    // Meta baixa demais: usa a menor meta que deixa o preço viável.
    const folga = 1 - e.variaveisPct / 100 - e.lucroPct / 100 - DIVISOR_MINIMO;
    if (folga <= 0.01) return { ok: false, motivo: "percentuais_altos" };
    metaUsada = Math.max(e.fixos / folga, e.meta);
    metaAjustada = metaUsada > e.meta;
    fixosPct = (e.fixos / metaUsada) * 100;
  }
  const somaPct = fixosPct + e.variaveisPct + e.lucroPct;
  const divisor = 1 - somaPct / 100;
  if (divisor < 0.05) return { ok: false, motivo: "percentuais_altos" };
  const precoExato = e.custo / divisor;
  return {
    ok: true,
    fixosPct,
    somaPct,
    metaUsada,
    metaAjustada,
    precoExato,
    preco: arredondarVitrine(precoExato),
    markup: precoExato / e.custo,
  };
}
