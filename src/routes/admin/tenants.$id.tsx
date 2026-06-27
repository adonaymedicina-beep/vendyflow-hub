import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/tenants/$id")({
  component: () => {
    const { id } = Route.useParams();
    return (
      <AdminPlaceholder
        title={`Tenant #${id}`}
        description="Ficha individual do tenant — visão consolidada por loja."
      />
    );
  },
});
