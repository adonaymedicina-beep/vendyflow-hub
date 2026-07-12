/**
 * VENDY360-DOC — Progresso de Onboarding
 * Arquivo: src/lib/onboarding-progress.ts
 *
 * Cálculo de progresso atual do usuário.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useEffect, useState } from "react";

export const ONBOARDING_STEP_KEYS = [
  "store_data",
  "first_product",
  "payment",
  "pdv_tour",
  "team",
  "whatsapp",
] as const;

export type OnboardingStepKey = (typeof ONBOARDING_STEP_KEYS)[number];

const prefix = "vendy360:onboarding";

export function onboardingDraftKey(tenantId: string, step: OnboardingStepKey) {
  return `${prefix}:${tenantId}:draft:${step}`;
}

export function onboardingActiveStepKey(tenantId: string) {
  return `${prefix}:${tenantId}:active-step`;
}

export function onboardingSkippedStepsKey(tenantId: string) {
  return `${prefix}:${tenantId}:skipped-steps`;
}

export function hasOnboardingDraft(tenantId: string, step: OnboardingStepKey) {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(onboardingDraftKey(tenantId, step)) !== null;
}

export function clearOnboardingDraft(tenantId: string, step: OnboardingStepKey) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(onboardingDraftKey(tenantId, step));
}

function readDraft<T>(tenantId: string, step: OnboardingStepKey, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(onboardingDraftKey(tenantId, step));
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export function useOnboardingDraft<T extends object>(
  tenantId: string,
  step: OnboardingStepKey,
  fallback: T,
) {
  const [draft, setDraft] = useState<T>(() => readDraft(tenantId, step, fallback));

  useEffect(() => {
    setDraft(readDraft(tenantId, step, fallback));
  }, [tenantId, step]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const serialized = JSON.stringify(draft);
    if (serialized === JSON.stringify(fallback)) {
      window.localStorage.removeItem(onboardingDraftKey(tenantId, step));
      return;
    }
    window.localStorage.setItem(onboardingDraftKey(tenantId, step), serialized);
  }, [tenantId, step, draft]);

  return [draft, setDraft, () => clearOnboardingDraft(tenantId, step)] as const;
}
