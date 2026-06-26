/**
 * VENDY360-DOC — PDV (Ponto de Venda)
 * Arquivo: src/routes/app/pdv.tsx
 *
 * Container do wizard de venda PosWizard (cliente → produtos → carrinho → pagamento → finalização).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { PosWizard } from "@/components/app/pos/PosWizard";

export const Route = createFileRoute("/app/pdv")({
  component: PDVPage,
});

function PDVPage() {
  return (
    <div className="h-[calc(100vh-40px)] px-6 pt-4 pb-2 overflow-hidden">
      <PosWizard />
    </div>

  );
}
