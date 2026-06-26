/**
 * VENDY360-DOC — Fases do Onboarding
 * Arquivo: src/lib/onboarding-phases.ts
 *
 * Definição das fases e ordem do wizard de onboarding.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { supabase } from "@/integrations/supabase/client";
import type { OnboardingStepKey } from "@/lib/onboarding-progress";

export const PHASE_STEPS: Record<1 | 2 | 3, OnboardingStepKey[]> = {
  1: ["store_data", "first_product"],
  2: ["payment", "pdv_tour"],
  3: ["team", "whatsapp"],
};

export type OnboardingPhasesRow = {
  tenant_id: string;
  phase1_complete: boolean;
  phase2_complete: boolean;
  phase3_complete: boolean;
  phase1_completed_at: string | null;
  phase2_completed_at: string | null;
  phase3_completed_at: string | null;
  skipped_steps: string[];
  active_step: string | null;
};

export async function getOnboardingPhases(tenantId: string): Promise<OnboardingPhasesRow | null> {
  const { data } = await supabase
    .from("onboarding_phases" as any)
    .select("*")
    .eq("tenant_id", tenantId)
    .maybeSingle();
  return (data as any) ?? null;
}

/**
 * Recompute phaseN_complete from completed steps and persisted skipped steps,
 * then upsert into onboarding_phases.
 * - Phase 1: requires BOTH steps actually completed (essential, blocks /app).
 * - Phase 2/3: complete when each step is either completed or skipped.
 */
export async function syncOnboardingPhases(
  tenantId: string,
  completed: OnboardingStepKey[],
  skipped: OnboardingStepKey[],
  activeStep?: string | null,
) {
  const completedSet = new Set(completed);
  const skippedSet = new Set(skipped);

  const phase1 = PHASE_STEPS[1].every((s) => completedSet.has(s));
  const phase2 = PHASE_STEPS[2].every((s) => completedSet.has(s) || skippedSet.has(s));
  const phase3 = PHASE_STEPS[3].every((s) => completedSet.has(s) || skippedSet.has(s));

  const now = new Date().toISOString();
  const current = await getOnboardingPhases(tenantId);

  const payload: any = {
    tenant_id: tenantId,
    phase1_complete: phase1,
    phase2_complete: phase2,
    phase3_complete: phase3,
    phase1_completed_at: phase1 ? (current?.phase1_completed_at ?? now) : null,
    phase2_completed_at: phase2 ? (current?.phase2_completed_at ?? now) : null,
    phase3_completed_at: phase3 ? (current?.phase3_completed_at ?? now) : null,
    skipped_steps: skipped,
    active_step: activeStep ?? null,
  };

  await supabase.from("onboarding_phases" as any).upsert(payload, { onConflict: "tenant_id" });
  return payload as OnboardingPhasesRow;
}
