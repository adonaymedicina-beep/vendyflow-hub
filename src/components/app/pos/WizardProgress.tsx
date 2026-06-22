import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WizardProgressProps {
  currentStep: number;
  steps: string[];
}

export const WizardProgress: React.FC<WizardProgressProps> = ({ currentStep, steps }) => {
  return (
    <div className="w-full rounded-lg border border-border bg-card px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <ol className="flex items-center w-full gap-2">
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isCurrent = stepNumber === currentStep;
          const isCompleted = stepNumber < currentStep;

          return (
            <React.Fragment key={step}>
              <li className="flex items-center gap-2.5 min-w-0">
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                    isCurrent && "bg-primary text-primary-foreground",
                    isCompleted && "bg-primary/10 text-primary",
                    !isCurrent && !isCompleted && "bg-muted text-muted-foreground border border-border",
                  )}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : stepNumber}
                </span>
                <span
                  className={cn(
                    "text-sm truncate",
                    isCurrent && "font-semibold text-foreground",
                    isCompleted && "font-medium text-foreground",
                    !isCurrent && !isCompleted && "text-muted-foreground",
                  )}
                >
                  {step}
                </span>
              </li>
              {index < steps.length - 1 && (
                <li
                  aria-hidden
                  className={cn(
                    "flex-1 h-px",
                    stepNumber < currentStep ? "bg-primary/40" : "bg-border",
                  )}
                />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </div>
  );
};
