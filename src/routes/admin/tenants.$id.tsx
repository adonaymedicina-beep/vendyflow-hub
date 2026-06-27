import { createFileRoute } from "@tanstack/react-router";
import { TenantDetail } from "@/components/admin/tenants/TenantDetail";

export const Route = createFileRoute("/admin/tenants/$id")({
  component: function TenantDetailRoute() {
    const { id } = Route.useParams();
    return <TenantDetail tenantId={id} />;
  },
});
