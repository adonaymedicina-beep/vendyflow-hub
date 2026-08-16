/**
 * VENDY360-DOC — Platform Admin · Tenants (lista)
 * Arquivo: src/routes/admin/tenants.index.tsx
 */

import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin/AdminStates";
import { TenantsView } from "@/components/admin/TenantsView";

export const Route = createFileRoute("/admin/tenants/")({
  component: () => (
    <div>
      <AdminPageHeader
        title="Tenants"
        description="Lojistas da plataforma: plano, status, trial e impersonação."
      />
      <TenantsView />
    </div>
  ),
});
