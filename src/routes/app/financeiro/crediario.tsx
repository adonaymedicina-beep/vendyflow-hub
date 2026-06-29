/**
 * VENDY360-DOC — Crediário (legado / redirect)
 * Mantido apenas para compatibilidade com links antigos.
 * A página real foi unificada em /app/financeiro/recebimentos (aba Crediário).
 */

import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/app/financeiro/crediario")({
  beforeLoad: () => {
    throw redirect({ to: "/app/financeiro/recebimentos", search: { tab: "crediario" } });
  },
});
