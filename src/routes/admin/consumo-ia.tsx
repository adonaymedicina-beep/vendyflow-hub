import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/consumo-ia")({
  component: () => (
    <AdminPlaceholder
      title="Consumo de IA"
      description="Uso de tokens e custos do Lovable AI Gateway por tenant."
    />
  ),
});
