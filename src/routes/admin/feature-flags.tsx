import { createFileRoute } from "@tanstack/react-router";
import { FeatureFlagsView } from "@/components/admin/FeatureFlagsView";

export const Route = createFileRoute("/admin/feature-flags")({
  component: () => <FeatureFlagsView />,
});
