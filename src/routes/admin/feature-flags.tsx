/**
 * VENDY360-DOC — Platform Admin · Feature Flags
 * Arquivo: src/routes/admin/feature-flags.tsx
 */

import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin/AdminStates";
import { FeatureFlagsView } from "@/components/admin/FeatureFlagsView";

export const Route = createFileRoute("/admin/feature-flags")({
  component: () => (
    <div>
      <AdminPageHeader
        title="Feature Flags"
        description="Liberação de recursos por plano, tenant e rollout progressivo."
      />
      <FeatureFlagsView />
    </div>
  ),
});
