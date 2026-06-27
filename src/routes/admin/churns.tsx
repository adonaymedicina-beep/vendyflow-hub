import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/churns")({
  component: () => (
    <AdminPlaceholder title="Churns" description="Cancelamentos e motivos de churn." />
  ),
});
