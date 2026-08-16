/**
 * VENDY360-DOC — Platform Admin · Suporte / Chamados
 * Arquivo: src/routes/admin/suporte.tsx
 */

import { createFileRoute } from "@tanstack/react-router";
import { SupportView } from "@/components/admin/SupportView";

export const Route = createFileRoute("/admin/suporte")({
  component: SupportView,
});
