/**
 * VENDY360-DOC — Platform Admin · Assinaturas
 * Arquivo: src/routes/admin/assinaturas.tsx
 */

import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin/AdminStates";
import { SubscriptionsView } from "@/components/admin/SubscriptionsView";

export const Route = createFileRoute("/admin/assinaturas")({
  component: () => (
    <div>
      <AdminPageHeader
        title="Assinaturas"
        description="Receita recorrente, cobranças, cancelamentos e inadimplência."
      />
      <SubscriptionsView />
    </div>
  ),
});
