import { createFileRoute } from "@tanstack/react-router";
import { WaitingListView } from "@/components/admin/lista-espera/WaitingListView";

export const Route = createFileRoute("/admin/lista-espera")({
  component: WaitingListView,
});
