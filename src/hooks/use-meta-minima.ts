/**
 * Mínimo de faturamento no mês para a loja não ter prejuízo
 * (custos fixos ÷ (margem dos produtos − custos por venda)).
 * Retorna null enquanto não dá para calcular.
 */
import { useMetaSugestao } from "@/hooks/use-meta-sugestao";
import { useMargemProdutos } from "@/hooks/use-margem-produtos";
import { calcularMeta } from "@/lib/meta-sugerida";

export function useMetaMinima(): number | null {
  const sug = useMetaSugestao();
  const mp = useMargemProdutos();
  const r = calcularMeta({
    fixos: sug.custoFixoMensal,
    variaveisPct: sug.custoVariavelPercentual,
    lucroPct: 0,
    margemProdutos: mp.margem,
    diasNoMes: 30,
  });
  if (r.ok) return r.equilibrio;
  return null;
}
