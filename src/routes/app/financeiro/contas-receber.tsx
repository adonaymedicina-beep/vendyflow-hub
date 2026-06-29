/**
 * VENDY360-DOC — Contas a Receber (legado / redirect)
 * Mantido apenas para compatibilidade com links antigos.
 * A página real foi unificada em /app/financeiro/recebimentos (aba Todos os Recebíveis).
 */

import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/app/financeiro/contas-receber")({
  beforeLoad: () => {
    throw redirect({ to: "/app/financeiro/recebimentos", search: { tab: "todos" } });
  },
});
