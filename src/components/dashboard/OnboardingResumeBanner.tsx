/**
 * VENDY360-DOC — Retomar Onboarding
 * Arquivo: src/components/dashboard/OnboardingResumeBanner.tsx
 *
 * Banner que permite continuar o onboarding caso tenha sido pulado.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { IconSparkles, IconArrowRight, IconX } from "@tabler/icons-react";
import { useTenant } from "@/hooks/use-tenant";
import { getOnboardingPhases } from "@/lib/onboarding-phases";

const DISMISS_KEY = (tid: string) => `onboarding-banner-dismissed:${tid}`;

export function OnboardingResumeBanner() {
  const { tenantId } = useTenant();
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === "undefined" || !tenantId) return false;
    return window.localStorage.getItem(DISMISS_KEY(tenantId)) === "1";
  });

  const { data } = useQuery({
    queryKey: ["onboarding-phases", tenantId],
    queryFn: () => getOnboardingPhases(tenantId!),
    enabled: !!tenantId,
  });

  if (!data || dismissed || !tenantId) return null;
  // Only show when there's still something to do
  if (data.phase2_complete && data.phase3_complete) return null;

  const phasesDone =
    Number(data.phase1_complete) + Number(data.phase2_complete) + Number(data.phase3_complete);
  const nextPhase = !data.phase2_complete ? 2 : 3;

  function handleDismiss() {
    if (typeof window !== "undefined") window.localStorage.setItem(DISMISS_KEY(tenantId!), "1");
    setDismissed(true);
  }

  return (
    <div className="rounded-[14px] border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 px-5 py-4 flex items-center gap-3.5 mb-3">
      <div className="h-10 w-10 rounded-[10px] bg-white flex items-center justify-center shrink-0">
        <IconSparkles className="text-blue-600" size={20} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[13.5px] font-semibold text-blue-900">
          Continue configurando sua loja ({phasesDone}/3 fases)
        </div>
        <div className="text-[12px] text-blue-700/80">
          {data.skipped_steps.length > 0
            ? `Você tem ${data.skipped_steps.length} passo(s) pulado(s) — retome quando quiser.`
            : "Configure pagamentos, equipe e WhatsApp para liberar todos os recursos."}
        </div>
      </div>
      <IconLink
        to="/onboarding"
        search={{ phase: nextPhase } as any}
        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold rounded-[9px] px-5 py-2.5 transition-colors shrink-0"
      >
        Retomar
        <IconArrowRight size={16} />
      </IconLink>
      <button
        onClick={handleDismiss}
        className="h-8 w-8 rounded-full hover:bg-white/60 flex items-center justify-center text-blue-700 shrink-0"
        aria-label="Dispensar"
      >
        <IconX size={16} />
      </button>
    </div>
  );
}
