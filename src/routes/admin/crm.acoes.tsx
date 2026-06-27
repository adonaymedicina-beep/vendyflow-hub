import { createFileRoute } from "@tanstack/react-router";
import { AcoesQueue } from "@/components/admin/crm/AcoesQueue";

export const Route = createFileRoute("/admin/crm/acoes")({
  component: AcoesPage,
});

function AcoesPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Fila de Ações</h1>
        <p className="text-sm text-muted-foreground">Follow-ups agendados com lojistas.</p>
      </div>
      <AcoesQueue />
    </div>
  );
}
