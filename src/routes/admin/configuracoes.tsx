/**
 * VENDY360-DOC — Platform Admin · Configurações
 * Arquivo: src/routes/admin/configuracoes.tsx
 */

import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin/AdminStates";
import { SettingsView } from "@/components/admin/SettingsView";

export const Route = createFileRoute("/admin/configuracoes")({
  component: () => (
    <div>
      <AdminPageHeader
        title="Configurações"
        description="Plataforma, conta, equipe, billing, e-mail, API e segurança."
      />
      <SettingsView />
    </div>
  ),
});
