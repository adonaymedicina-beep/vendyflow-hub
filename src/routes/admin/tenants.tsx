import { createFileRoute } from "@tanstack/react-router";
import { TenantsView } from "@/components/admin/TenantsView";

export const Route = createFileRoute("/admin/tenants")({
  component: () => <TenantsView />,
});
