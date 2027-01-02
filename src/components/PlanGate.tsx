/**
 * Não há mais planos: este componente só mostra o conteúdo.
 * Mantido para não mexer em todas as telas que o usam.
 */

import { ReactNode } from "react";
import type { PlanFeature } from "@/lib/plan-features";

interface PlanGateProps {
  feature?: PlanFeature;
  featureName?: string;
  children: ReactNode;
}

export function PlanGate({ children }: PlanGateProps) {
  return <>{children}</>;
}
