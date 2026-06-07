import React from 'react';
import { cn } from '@/lib/utils';

interface WizardProgressProps {
  currentStep: number;
  steps: string[];
}

export const WizardProgress: React.FC<WizardProgressProps> = ({ currentStep, steps }) => {
  return (
    <div className="flex items-center justify-between w-full mb-8">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isCurrent = stepNumber === currentStep;
        const isCompleted = stepNumber < currentStep;

        return (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center gap-2 flex-1">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center font-black text-sm transition-all duration-300",
                  isCurrent
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                    : isCompleted
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-100 text-slate-400"
                )}
              >
                {isCompleted ? '✓' : stepNumber}
              </div>
              <span
                className={cn(
                  "text-[10px] font-black uppercase tracking-widest text-center transition-colors",
                  isCurrent ? "text-slate-900" : "text-slate-400"
                )}
              >
                {step}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className="h-px flex-1 bg-slate-200 mx-2 -mt-6" />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
