/**
 * Dados para o preço sugerido no cadastro do produto: custos fixos e por venda
 * (useCustos), meta de vendas do mês da loja (tabela metas) e lucro desejado
 * (metas_parametros.margem_lucro, o mesmo da sugestão de meta).
 */
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useCustos } from "@/hooks/use-custos";
import { useMetaSugestao } from "@/hooks/use-meta-sugestao";

export function usePrecoSugeridoBase() {
  const { tenantId } = useTenant();
  const { totais, grouped, isLoading: carregandoCustos } = useCustos();
  const { margem_lucro, salvar, isLoading: carregandoParams } = useMetaSugestao();
  const hoje = new Date().toISOString().slice(0, 10);

  const metaQuery = useQuery({
    queryKey: ["preco-sugerido-meta", tenantId, hoje.slice(0, 7)],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("metas")
        .select("valor_meta")
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .eq("tipo_periodo", "mes")
        .is("vendedora_id", null)
        .lte("data_inicio", hoje)
        .gte("data_fim", hoje);
      if (error) throw error;
      return (data ?? []).reduce((s, m) => s + Number(m.valor_meta || 0), 0);
    },
  });

  const repetidos = useMemo(() => {
    const vistos = new Set<string>();
    let n = 0;
    for (const c of grouped.fixo) {
      const k = c.nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
      if (vistos.has(k)) n += 1;
      vistos.add(k);
    }
    return n;
  }, [grouped.fixo]);

  return {
    fixos: totais.custoFixoMensal,
    variaveisPct: totais.custoVariavelPercentual,
    meta: metaQuery.data ?? 0,
    lucroPct: margem_lucro,
    salvarLucro: (v: number) => salvar.mutateAsync({ margem_lucro: v }),
    repetidos,
    carregando: carregandoCustos || carregandoParams || metaQuery.isLoading,
  };
}
