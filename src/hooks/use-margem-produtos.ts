/** Margem média dos produtos que têm preço de compra e de venda cadastrados. */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export function useMargemProdutos() {
  const { tenantId } = useTenant();
  const q = useQuery({
    queryKey: ["margem-produtos", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("preco_custo,preco_venda")
        .eq("tenant_id", tenantId!)
        .limit(5000);
      if (error) throw error;
      const ms = (data ?? [])
        .filter((p) => Number(p.preco_venda) > 0 && Number(p.preco_custo) > 0)
        .map((p) => 1 - Number(p.preco_custo) / Number(p.preco_venda));
      return {
        margem: ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : null,
        qtd: ms.length,
        total: (data ?? []).length,
      };
    },
  });
  return {
    margem: q.data?.margem ?? null,
    qtd: q.data?.qtd ?? 0,
    total: q.data?.total ?? 0,
    isLoading: q.isLoading,
  };
}
