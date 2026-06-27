import { createFileRoute } from "@tanstack/react-router";
import { WaitlistView } from "@/components/admin/WaitlistView";

export const Route = createFileRoute("/admin/lista-espera")({
  component: () => <WaitlistView />,
});
