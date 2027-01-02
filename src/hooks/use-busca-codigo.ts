import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { acharPorCodigo, type AchouCodigo } from "@/lib/codigo-barras";

const CODIGO_OK = /^[A-Za-z0-9._\-]{1,64}$/;

/**
 * Procura primeiro na lista já carregada no PDV; se não achar, pergunta ao banco
 * (o PDV só carrega os 100 primeiros produtos).
 */
export function useBuscaCodigo() {
  const { tenantId } = useTenant();
  return useCallback(
    async (locais: any[], codigo: string): Promise<AchouCodigo | null> => {
      const code = codigo.trim();
      if (!code) return null;
      const local = acharPorCodigo(locais, code);
      if (local) return local;
      if (!tenantId || !CODIGO_OK.test(code)) return null;

      const mapear = (p: any) => ({
        ...p,
        variantes: (p.produto_variantes || []).map((v: any) => ({
          ...v,
          estoque_fisico: v.estoque,
        })),
      });
      const sel = "*, produto_variantes(*)";

      const { data: v } = await supabase
        .from("produto_variantes")
        .select("id, produto_id")
        .eq("tenant_id", tenantId)
        .eq("ean", code)
        .eq("ativo", true)
        .maybeSingle();
      if (v?.produto_id) {
        const { data: p } = await supabase
          .from("produtos")
          .select(sel)
          .eq("id", v.produto_id)
          .eq("tenant_id", tenantId)
          .eq("ativo", true)
          .eq("produto_variantes.ativo", true)
          .maybeSingle();
        if (p) {
          const prod = mapear(p);
          return {
            produto: prod,
            variante: prod.variantes.find((x: any) => x.id === v.id) ?? null,
          };
        }
      }

      const { data: ps } = await supabase
        .from("produtos")
        .select(sel)
        .eq("tenant_id", tenantId)
        .eq("ativo", true)
        .eq("produto_variantes.ativo", true)
        .or(`ean.eq.${code},codigo_barras.eq.${code},sku.eq.${code}`)
        .limit(1);
      const p = ps?.[0];
      return p ? { produto: mapear(p), variante: null } : null;
    },
    [tenantId],
  );
}
