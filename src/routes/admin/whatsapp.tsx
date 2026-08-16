/**
 * VENDY360-DOC — Platform Admin · WhatsApp / Z-API
 * Arquivo: src/routes/admin/whatsapp.tsx
 */

import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin/AdminStates";
import { WhatsAppView } from "@/components/admin/WhatsAppView";

export const Route = createFileRoute("/admin/whatsapp")({
  component: () => (
    <div>
      <AdminPageHeader
        title="WhatsApp / Z-API"
        description="Conexão, filas, webhooks e monitoramento das contas dos lojistas."
      />
      <WhatsAppView />
    </div>
  ),
});
