import { createFileRoute } from "@tanstack/react-router";
import { FunilBoard } from "@/components/admin/crm/FunilBoard";

export const Route = createFileRoute("/admin/crm/funil")({
  component: FunilPage,
});

function FunilPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Funil de Lojistas</h1>
        <p className="text-sm text-muted-foreground">Arraste cards entre estágios para atualizar o ciclo de vida.</p>
      </div>
      <FunilBoard />
    </div>
  );
}
