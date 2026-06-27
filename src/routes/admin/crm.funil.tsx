import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/crm/funil")({
  component: () => (
    <AdminPlaceholder
      title="Funil de Lojistas"
      description="Kanban de assinantes por estágio do ciclo de vida."
    />
  ),
});
