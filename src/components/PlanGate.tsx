/**
 * VENDY360-DOC — Gate de Plano
 * Arquivo: src/components/PlanGate.tsx
 *
 * Bloqueia features não incluídas no plano atual do tenant.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { IconLock, IconSparkles, IconArrowRight } from "@tabler/icons-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useFeature, type PlanFeature } from "@/lib/plan-features";

interface PlanGateProps {
  feature: PlanFeature;
  featureName?: string;
  children: ReactNode;
}

export function PlanGate({ feature, featureName, children }: PlanGateProps) {
  const { data: allowed, isLoading } = useFeature(feature);

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[40vh]">
        <div className="animate-pulse text-muted-foreground text-sm">
          Verificando seu plano...
        </div>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <Card className="border-dashed">
          <CardContent className="p-10 flex flex-col items-center text-center gap-4">
            <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
              <IconLock className="text-primary" size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-semibold flex items-center gap-2 justify-center">
                <IconSparkles className="text-primary" size={20} />
                Disponível em planos superiores
              </h2>
              <p className="text-muted-foreground mt-2 max-w-md">
                A funcionalidade <strong>{featureName ?? feature}</strong> não está
                incluída no seu plano atual. Faça upgrade para liberar agora.
              </p>
            </div>
            <Button asChild size="lg">
              <IconLink to="/app/configuracoes">
                Ver planos disponíveis
                <IconArrowRight className="ml-2" size={16} />
              </IconLink>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
