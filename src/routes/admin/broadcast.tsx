import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { BroadcastComposer } from "@/components/admin/broadcast/BroadcastComposer";

export const Route = createFileRoute("/admin/broadcast")({
  validateSearch: z.object({ from: z.string().uuid().optional() }),
  component: BroadcastPage,
});

function BroadcastPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Broadcast</h1>
        <p className="text-sm text-muted-foreground">Envie mensagens em massa para segmentos de lojistas.</p>
      </div>
      <BroadcastComposer />
    </div>
  );
}
