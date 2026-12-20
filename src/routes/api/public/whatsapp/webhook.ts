/**
 * Webhook WhatsApp (Z-API) — formato com segredo no cabeçalho `x-webhook-secret`.
 * A lógica fica em src/lib/whatsapp-webhook.server.ts (compartilhada com webhook/$secret).
 */
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/whatsapp/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleZapiWebhook } = await import("@/lib/whatsapp-webhook.server");
        return handleZapiWebhook(request);
      },
      OPTIONS: async () => {
        const { WEBHOOK_OPTIONS } = await import("@/lib/whatsapp-webhook.server");
        return WEBHOOK_OPTIONS();
      },
    },
  },
});
