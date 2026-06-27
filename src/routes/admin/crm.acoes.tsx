import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/crm/acoes")({
  component: () => (
    <AdminPlaceholder
      title="Fila de Ações"
      description="Follow-ups e tarefas com lojistas."
    />
  ),
});
