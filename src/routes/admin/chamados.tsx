import { createFileRoute } from "@tanstack/react-router";
import { SupportView } from "@/components/admin/SupportView";

export const Route = createFileRoute("/admin/chamados")({
  component: () => <SupportView />,
});
