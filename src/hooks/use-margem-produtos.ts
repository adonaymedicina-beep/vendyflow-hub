/**
 * Margem usada na meta e no preço sugerido.
 * 1) Margem REAL das vendas dos últimos 90 dias (ponderada pelo que saiu);
 * 2) se há poucas vendas com custo, média dos produtos cadastrados com preço de compra.
 */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { margemDasVendas } from "@/lib/margem-real";

export function useMargemProdutos() {
  const { tenantId } = useTenant();
  const q = useQuery({
    queryKey: ["margem-produtos", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const desde = new Date(Date.now() - 90 * 86400000).toISOString();
      const { data: itens } = await supabase
        .from("itens_venda")
        .select("total,quantidade,custo_unitario,vendas!inner(status)")
        .eq("tenant_id", tenantId!)
        .gte("created_at", desde)
        .not("vendas.status", "in", "(cancelada,estornada)")
        .limit(20000);
      const real = margemDasVendas((itens ?? []) as never);

      const { data, error } = await supabase
        .from("produtos")
        .select("preco_custo,preco_venda")
        .eq("tenant_id", tenantId!)
        .limit(5000);
      if (error) throw error;
      const ms = (data ?? [])
        .filter((p) => Number(p.preco_venda) > 0 && Number(p.preco_custo) > 0)
        .map((p) => 1 - Number(p.preco_custo) / Number(p.preco_venda));
      const cadastro = ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : null;

      return {
        margem: real ? real.margem : cadastro,
        origem: (real ? "vendas" : "cadastro") as "vendas" | "cadastro",
        qtd: ms.length,
        itensVendas: real?.itens ?? 0,
        total: (data ?? []).length,
      };
    },
  });
  return {
    margem: q.data?.margem ?? null,
    origem: q.data?.origem ?? "cadastro",
    qtd: q.data?.qtd ?? 0,
    itensVendas: q.data?.itensVendas ?? 0,
    total: q.data?.total ?? 0,
    isLoading: q.isLoading,
  };
}
