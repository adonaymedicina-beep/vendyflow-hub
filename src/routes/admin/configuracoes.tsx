import { createFileRoute } from "@tanstack/react-router";
import { SettingsView } from "@/components/admin/SettingsView";

export const Route = createFileRoute("/admin/configuracoes")({
  component: () => <SettingsView />,
});
