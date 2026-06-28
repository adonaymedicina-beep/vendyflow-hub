import { createFileRoute } from "@tanstack/react-router";
import { LogsView } from "@/components/admin/logs/LogsView.tsx";

export const Route = createFileRoute("/admin/logs")({
  component: LogsView,
});
