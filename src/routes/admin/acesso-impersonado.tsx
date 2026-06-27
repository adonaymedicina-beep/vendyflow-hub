import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "@/components/admin/layout/AdminPlaceholder";

export const Route = createFileRoute("/admin/acesso-impersonado")({
  component: () => (
    <AdminPlaceholder
      title="Acesso Impersonado"
      description="Log de sessões em que um admin assumiu identidade de um lojista."
    />
  ),
});
