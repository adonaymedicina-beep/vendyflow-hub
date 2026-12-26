/** Ofertas do PDV: regras ativas e produtos que costumam sair juntos. */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { OfertaPdv } from "@/lib/ofertas-pdv";

const COLS =
  "id, tipo, nome, ativo, valor_minimo, qtd_minima, desconto_percent, margem_piso_percent";

export type OfertaPdvRow = OfertaPdv & { ativo: boolean };

const norm = (r: any): OfertaPdvRow => ({
  ...r,
  desconto_percent: Number(r.desconto_percent),
  margem_piso_percent: Number(r.margem_piso_percent),
});

export function useOfertasPdv(tenantId: string | null | undefined, somenteAtivas: boolean) {
  return useQuery({
    queryKey: ["ofertas-pdv", tenantId, somenteAtivas],
    enabled: !!tenantId,
    staleTime: 60_000,
    queryFn: async () => {
      let q = supabase
        .from("ofertas_pdv" as any)
        .select(COLS)
        .eq("tenant_id", tenantId!)
        .order("created_at");
      if (somenteAtivas) q = q.eq("ativo", true);
      const { data, error } = await q;
      if (error) throw error;
      return ((data as any[]) ?? []).map(norm);
    },
  });
}

/** produto → produto → quantas vezes saíram na mesma venda (últimos 90 dias). */
export function useCoOcorrencia(tenantId: string | null | undefined) {
  return useQuery({
    queryKey: ["co-ocorrencia", tenantId],
    enabled: !!tenantId,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const desde = new Date(Date.now() - 90 * 86400000).toISOString();
      const { data } = await supabase
        .from("itens_venda")
        .select("venda_id, produto_id")
        .eq("tenant_id", tenantId!)
        .gte("created_at", desde)
        .limit(8000);
      const porVenda = new Map<string, Set<string>>();
      for (const r of (data as any[]) ?? []) {
        if (!porVenda.has(r.venda_id)) porVenda.set(r.venda_id, new Set());
        porVenda.get(r.venda_id)!.add(r.produto_id);
      }
      const co: Record<string, Record<string, number>> = {};
      for (const set of porVenda.values()) {
        const ids = [...set];
        for (const a of ids)
          for (const b of ids) {
            if (a === b) continue;
            co[a] ??= {};
            co[a][b] = (co[a][b] ?? 0) + 1;
          }
      }
      return co;
    },
  });
}
