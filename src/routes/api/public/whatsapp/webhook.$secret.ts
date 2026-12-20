/**
 * Webhook WhatsApp (Z-API) — segredo no caminho da URL (a Z-API não envia cabeçalhos).
 */
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/whatsapp/webhook/$secret")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { handleZapiWebhook } = await import("@/lib/whatsapp-webhook.server");
        return handleZapiWebhook(request, params.secret);
      },
      OPTIONS: async () => {
        const { WEBHOOK_OPTIONS } = await import("@/lib/whatsapp-webhook.server");
        return WEBHOOK_OPTIONS();
      },
    },
  },
});
