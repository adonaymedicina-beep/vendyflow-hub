import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/onboarding-tracking")({
  component: () => (
    <AdminPlaceholder
      title="Onboarding Tracking"
      description="Progresso de ativação por tenant."
    />
  ),
});
