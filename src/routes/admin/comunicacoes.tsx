/**
 * VENDY360-DOC — Platform Admin · Comunicações
 * Arquivo: src/routes/admin/comunicacoes.tsx
 */

import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin/AdminStates";
import { CommunicationView } from "@/components/admin/CommunicationView";

export const Route = createFileRoute("/admin/comunicacoes")({
  component: () => (
    <div>
      <AdminPageHeader
        title="Comunicações"
        description="Campanhas por e-mail, banner, in-app e WhatsApp para a base de lojistas."
      />
      <CommunicationView />
    </div>
  ),
});
