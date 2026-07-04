/**
 * VENDY360-DOC — Feature Flags por Plano
 * Arquivo: src/lib/plan-features.ts
 *
 * Mapeia quais recursos cada plano (Free/Pro/Plus) libera.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export type PlanFeature =
  | "pdv"
  | "estoque"
  | "financeiro"
  | "crm_basico"
  | "crm_completo"
  | "fidelidade"
  | "malinha"
  | "campanhas"
  | "lubot_vendas_wpp"
  | "zapi_propria"
  | "multi_loja"
  | "central_ia"
  | "api_access"
  | "webhooks"
  | "produtos_limit"
  | "usuarios_limit";

// Libera todas as features fora de produção (preview/dev da Lovable, localhost).
// Em produção real (vendy360.com.br) isto é false e o gate por plano volta a valer.
const PREVIEW_UNLOCK: boolean = (() => {
  if (import.meta.env.VITE_PREVIEW_UNLOCK === "true") return true;
  if (import.meta.env.DEV) return true;
  if (typeof window !== "undefined") {
    const h = window.location.hostname;
    if (
      h === "localhost" ||
      h === "127.0.0.1" ||
      h.endsWith(".lovable.app") ||
      h.endsWith(".lovableproject.com") ||
      h.endsWith(".lovable.dev")
    ) {
      return true;
    }
  }
  return false;
})();

export function useFeature(feature: PlanFeature) {
  const { tenantId } = useTenant();

  return useQuery({
    queryKey: ["feature", tenantId, feature, PREVIEW_UNLOCK],
    queryFn: async () => {
      if (PREVIEW_UNLOCK) return true;
      if (!tenantId) return false;
      const { data, error } = await supabase.rpc("check_feature", {
        _tenant_id: tenantId,
        _feature: feature,
      });
      if (error) throw error;
      return !!data;
    },
    enabled: PREVIEW_UNLOCK || !!tenantId,
    staleTime: 60_000,
  });
}

export function useFeatureLimit(feature: PlanFeature) {
  const { tenantId } = useTenant();
  return useQuery({
    queryKey: ["feature-limit", tenantId, feature, PREVIEW_UNLOCK],
    queryFn: async () => {
      if (PREVIEW_UNLOCK) return 999999;
      if (!tenantId) return null;
      const { data, error } = await supabase.rpc("get_feature_limit", {
        _tenant_id: tenantId,
        _feature: feature,
      });
      if (error) throw error;
      return data as number | null;
    },
    enabled: PREVIEW_UNLOCK || !!tenantId,
    staleTime: 60_000,
  });
}
