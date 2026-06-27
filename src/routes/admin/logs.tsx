import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/logs")({
  component: () => (
    <AdminPlaceholder
      title="Logs de Auditoria"
      description="Histórico de ações executadas por admins."
    />
  ),
});
