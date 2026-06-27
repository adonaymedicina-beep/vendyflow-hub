import { createFileRoute } from "@tanstack/react-router";
import { CommunicationView } from "@/components/admin/CommunicationView";

export const Route = createFileRoute("/admin/broadcast")({
  component: () => <CommunicationView />,
});
