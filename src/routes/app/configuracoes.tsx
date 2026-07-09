/**
 * VENDY360 — Configurações (layout)
 * src/routes/app/configuracoes.tsx
 *
 * Layout pai do grupo Configurações. Apenas renderiza <Outlet /> para que
 * as sub-rotas (index, assistente, lojas, fiscal, etc.) apareçam corretamente.
 */

import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/app/configuracoes")({
  component: () => <Outlet />,
});
