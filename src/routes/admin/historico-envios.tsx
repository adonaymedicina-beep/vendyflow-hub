import { createFileRoute } from "@tanstack/react-router";
import { HistoricoEnvios } from "@/components/admin/broadcast/HistoricoEnvios";

export const Route = createFileRoute("/admin/historico-envios")({
  component: HistoricoPage,
});

function HistoricoPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Histórico de Envios</h1>
        <p className="text-sm text-muted-foreground">Log completo de broadcasts.</p>
      </div>
      <HistoricoEnvios />
    </div>
  );
}
