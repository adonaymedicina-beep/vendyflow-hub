import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/automacoes")({
  component: () => (
    <AdminPlaceholder
      title="Automações"
      description="Réguas automáticas de ciclo de vida do assinante."
    />
  ),
});
