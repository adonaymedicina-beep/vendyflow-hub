/**
 * VENDY360-DOC — Hook useMetaSugestao
 * src/hooks/use-meta-sugestao.ts
 *
 * Calcula meta sugerida do mês a partir dos custos (useCustos) e dos
 * parâmetros de margem (tabela metas_parametros). Filtrado por tenant_id.
 */

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useCustos } from "@/hooks/use-custos";

export interface MetaParametros {
  margem_lucro: number;
  margem_seguranca: number;
}

export function useMetaSugestao() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const { totais } = useCustos();

  const paramsQuery = useQuery({
    queryKey: ["metas-parametros", tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<MetaParametros> => {
      const { data, error } = await supabase
        .from("metas_parametros" as any)
        .select("margem_lucro, margem_seguranca")
        .eq("tenant_id", tenantId!)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        // Seed idempotente via upsert
        const { data: created, error: upErr } = await supabase
          .from("metas_parametros" as any)
          .upsert(
            { tenant_id: tenantId!, margem_lucro: 20, margem_seguranca: 10 },
            { onConflict: "tenant_id" },
          )
          .select("margem_lucro, margem_seguranca")
          .single();
        if (upErr) throw upErr;
        return {
          margem_lucro: Number((created as any).margem_lucro),
          margem_seguranca: Number((created as any).margem_seguranca),
        };
      }
      return {
        margem_lucro: Number((data as any).margem_lucro),
        margem_seguranca: Number((data as any).margem_seguranca),
      };
    },
  });

  const salvar = useMutation({
    mutationFn: async (p: Partial<MetaParametros>) => {
      if (!tenantId) throw new Error("Sem tenant");
      const patch: any = { tenant_id: tenantId };
      if (p.margem_lucro !== undefined) patch.margem_lucro = p.margem_lucro;
      if (p.margem_seguranca !== undefined) patch.margem_seguranca = p.margem_seguranca;
      const { error } = await supabase
        .from("metas_parametros" as any)
        .upsert(patch, { onConflict: "tenant_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["metas-parametros", tenantId] });
    },
  });

  const calc = useMemo(() => {
    const cf = totais.custoFixoMensal || 0;
    const cvPct = totais.custoVariavelPercentual || 0;
    const cmv = totais.custoMercadoria || 0;
    const m = paramsQuery.data?.margem_lucro ?? 20;
    const seg = paramsQuery.data?.margem_seguranca ?? 10;

    const cvFrac = cvPct / 100;
    const mFrac = m / 100;

    const denomEq = 1 - cvFrac;
    const pontoEquilibrio = denomEq > 0.001 ? (cf + cmv) / denomEq : 0;

    const denom = 1 - cvFrac - mFrac;
    const impossivel = denom <= 0.02;
    const metaSugerida = impossivel ? 0 : (cf + cmv) / denom;

    const minimoSeguro = pontoEquilibrio * (1 + seg / 100);

    const hoje = new Date();
    const diasNoMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
    const metaDia = diasNoMes > 0 && !impossivel ? metaSugerida / diasNoMes : 0;
    const lucroEstimado = impossivel ? 0 : metaSugerida * mFrac;

    return {
      pontoEquilibrio,
      metaSugerida,
      minimoSeguro,
      metaDia,
      lucroEstimado,
      impossivel,
      diasNoMes,
      margem_lucro: m,
      margem_seguranca: seg,
      custoFixoMensal: cf,
      custoVariavelPercentual: cvPct,
      custoMercadoria: cmv,
    };
  }, [totais, paramsQuery.data]);

  return {
    ...calc,
    isLoading: paramsQuery.isLoading,
    salvar,
  };
}
