/**
 * PDV (Ponto de Venda) — tela única (novo layout).
 * O fluxo em etapas continua disponível em /app/pdv-classico.
 */

import { createFileRoute } from "@tanstack/react-router";
import { PosWizard } from "@/components/app/pos/PosWizard";

export const Route = createFileRoute("/app/pdv")({
  component: PDVPage,
});

function PDVPage() {
  return (
    <div className="px-6 pt-4 pb-6">
      <PosWizard modo="novo" />
    </div>
  );
}
