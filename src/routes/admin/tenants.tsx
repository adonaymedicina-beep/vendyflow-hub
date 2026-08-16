/**
 * VENDY360-DOC — Platform Admin · Tenants (layout)
 * Arquivo: src/routes/admin/tenants.tsx
 *
 * Layout do grupo Tenants: apenas renderiza as sub-rotas (lista e detalhe).
 */

import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/tenants")({
  component: () => <Outlet />,
});
