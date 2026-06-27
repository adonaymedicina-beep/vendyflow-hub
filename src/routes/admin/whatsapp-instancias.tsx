import { createFileRoute } from "@tanstack/react-router";
import { WhatsAppView } from "@/components/admin/WhatsAppView";

export const Route = createFileRoute("/admin/whatsapp-instancias")({
  component: () => <WhatsAppView />,
});
