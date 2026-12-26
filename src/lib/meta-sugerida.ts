/**
 * Meta de vendas do mês a partir do lucro desejado.
 *
 * margem de contribuição = margem média dos produtos − custos por venda (%)
 * ponto de equilíbrio    = custos fixos ÷ margem de contribuição
 * meta para o lucro      = custos fixos ÷ (margem de contribuição − lucro desejado)
 */
export interface EntradaMeta {
  /** Soma dos custos fixos do mês, em reais. */
  fixos: number;
  /** Soma dos custos por venda, em %. */
  variaveisPct: number;
  /** Lucro desejado sobre o faturamento, em %. */
  lucroPct: number;
  /** Margem média dos produtos (0 a 1), ou null se nenhum produto tem custo cadastrado. */
  margemProdutos: number | null;
  /** Dias do mês, para a meta diária. */
  diasNoMes: number;
}

export type ResultadoMeta =
  | { ok: false; motivo: "sem_margem" | "sem_fixos" | "impossivel"; equilibrio?: number }
  | {
      ok: true;
      contribuicao: number;
      equilibrio: number;
      meta: number;
      metaDia: number;
      lucro: number;
    };

export function calcularMeta(e: EntradaMeta): ResultadoMeta {
  if (e.margemProdutos === null) return { ok: false, motivo: "sem_margem" };
  if (!(e.fixos > 0)) return { ok: false, motivo: "sem_fixos" };
  const contribuicao = e.margemProdutos - e.variaveisPct / 100;
  if (contribuicao <= 0.02) return { ok: false, motivo: "impossivel" };
  const equilibrio = e.fixos / contribuicao;
  const folga = contribuicao - e.lucroPct / 100;
  if (folga <= 0.02) return { ok: false, motivo: "impossivel", equilibrio };
  const meta = e.fixos / folga;
  return {
    ok: true,
    contribuicao,
    equilibrio,
    meta,
    metaDia: e.diasNoMes > 0 ? meta / e.diasNoMes : 0,
    lucro: meta * (e.lucroPct / 100),
  };
}
