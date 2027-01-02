/**
 * VENDY360-DOC — Feature Flags por Plano
 * Arquivo: src/lib/plan-features.ts
 *
 * Mapeia quais recursos cada plano (Free/Pro/Plus) libera.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Supabase).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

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

// Não há mais planos: todas as funções estão liberadas e não existe limite.
const LIBERADO = { data: true, isLoading: false } as const;
const SEM_LIMITE = { data: null as number | null, isLoading: false } as const;

export function useFeature(_feature: PlanFeature) {
  return LIBERADO;
}

export function useFeatureLimit(_feature: PlanFeature) {
  return SEM_LIMITE;
}
