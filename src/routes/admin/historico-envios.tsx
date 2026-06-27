import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/historico-envios")({
  component: () => (
    <AdminPlaceholder
      title="Histórico de Envios"
      description="Logs de campanhas e notificações enviadas."
    />
  ),
});
