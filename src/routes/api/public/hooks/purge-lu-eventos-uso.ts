/**
 * VENDY360-DOC — Cron: Retenção de lu_eventos_uso
 * Arquivo: src/routes/api/public/hooks/purge-lu-eventos-uso.ts
 *
 * Remove registros de `lu_eventos_uso` com mais de 90 dias. Roda como
 * service_role (supabaseAdmin) para bypassar RLS. Não altera policies de
 * SELECT/INSERT existentes; apenas expurga dados antigos.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 */

import { createFileRoute } from "@tanstack/react-router";
import { requireCronSecret } from "@/lib/cron-auth.server";

export const Route = createFileRoute("/api/public/hooks/purge-lu-eventos-uso")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const guard = requireCronSecret(request);
        if (guard) return guard;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 90);
        const cutoffIso = cutoff.toISOString();

        const { data, error } = await supabaseAdmin
          .from("lu_eventos_uso")
          .delete()
          .lt("created_at", cutoffIso)
          .select("id");

        if (error) return Response.json({ error: error.message }, { status: 500 });

        return Response.json({ ok: true, deleted: data?.length ?? 0, cutoff: cutoffIso });
      },
    },
  },
});
