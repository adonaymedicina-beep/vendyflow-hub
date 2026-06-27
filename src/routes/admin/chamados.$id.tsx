import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/chamados/$id")({
  component: () => {
    const { id } = Route.useParams();
    return (
      <AdminPlaceholder
        title={`Chamado #${id}`}
        description="Thread completa do ticket de suporte."
      />
    );
  },
});
