import { createFileRoute } from "@tanstack/react-router";
import { TenantsList } from "@/components/admin/tenants/TenantsList";

export const Route = createFileRoute("/admin/tenants")({
  component: TenantsList,
});
