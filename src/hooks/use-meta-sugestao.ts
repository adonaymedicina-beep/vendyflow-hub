/**
 * VENDY360-DOC — Hook useMetaSugestao
 * src/hooks/use-meta-sugestao.ts
 *
 * Parâmetros da meta sugerida: custos fixos e por venda (useCustos) e lucro
 * desejado (tabela metas_parametros). O cálculo está em lib/meta-sugerida.ts.
 */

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

  return {
    margem_lucro: paramsQuery.data?.margem_lucro ?? 20,
    margem_seguranca: paramsQuery.data?.margem_seguranca ?? 10,
    custoFixoMensal: totais.custoFixoMensal || 0,
    custoVariavelPercentual: totais.custoVariavelPercentual || 0,
    isLoading: paramsQuery.isLoading,
    salvar,
  };
}
