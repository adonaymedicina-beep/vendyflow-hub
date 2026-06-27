import { createFileRoute } from "@tanstack/react-router";
import { SubscriptionsView } from "@/components/admin/SubscriptionsView";

export const Route = createFileRoute("/admin/assinaturas")({
  component: () => <SubscriptionsView />,
});
