import { createFileRoute } from "@tanstack/react-router";
import { OnboardingTrackingView } from "@/components/admin/onboarding/OnboardingTrackingView";

export const Route = createFileRoute("/admin/onboarding-tracking")({
  component: OnboardingTrackingView,
});
