import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/health")({
  component: () => (
    <AdminPlaceholder
      title="Health da Plataforma"
      description="Status de serviços, jobs e integrações."
    />
  ),
});
