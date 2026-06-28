/**
 * VENDY360-DOC — Barra de Progresso do PDV
 * Arquivo: src/components/app/pos/WizardProgress.tsx
 *
 * Indicador visual de etapas concluídas no wizard.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React from 'react';
import { IconUser, IconPackage, IconShoppingCart, IconCreditCard, IconCircleCheck, IconCheck, IconChevronRight } from "@tabler/icons-react";
import { cn } from '@/lib/utils';

interface WizardProgressProps {
  currentStep: number;
  steps: string[];
}

const stepIcons = [IconUser, IconPackage, IconShoppingCart, IconCreditCard, IconCircleCheck];

export const WizardProgress: React.FC<WizardProgressProps> = ({ currentStep, steps }) => {
  return (
    <div className="flex items-stretch gap-2 w-full">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isCurrent = stepNumber === currentStep;
        const isCompleted = stepNumber < currentStep;
        const Icon = stepIcons[index] || IconUser;

        return (
          <React.Fragment key={step}>
            <div
              className={cn(
                "flex-1 flex items-center gap-3 px-5 py-4 rounded-2xl border transition-all duration-300",
                isCurrent
                  ? "bg-blue-600 border-blue-600 shadow-lg shadow-blue-600/30"
                  : isCompleted
                  ? "bg-white border-slate-100"
                  : "bg-white border-slate-100"
              )}
            >
              <div
                className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center font-semibold text-sm shrink-0 transition-all",
                  isCurrent
                    ? "bg-white/20 text-white"
                    : isCompleted
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-100 text-slate-400"
                )}
              >
                {isCompleted ? <IconCheck size={20} /> : stepNumber}
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className={cn(
                    "flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em]",
                    isCurrent ? "text-white/70" : "text-slate-400"
                  )}
                >
                  <Icon className="w-3 h-3" /> Etapa {stepNumber}
                </div>
                <p
                  className={cn(
                    "font-semibold text-base truncate mt-0.5",
                    isCurrent ? "text-white" : isCompleted ? "text-slate-900" : "text-slate-900"
                  )}
                >
                  {step}
                </p>
              </div>
            </div>
            {index < steps.length - 1 && (
              <div className="flex items-center text-slate-300 shrink-0">
                <IconChevronRight size={20} />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
