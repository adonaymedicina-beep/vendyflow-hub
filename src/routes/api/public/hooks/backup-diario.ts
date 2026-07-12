/**
 * VENDY360-DOC — Cron: Backup diário
 * Arquivo: src/routes/api/public/hooks/backup-diario.ts
 *
 * Executa backup diário de cada tenant.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { requireCronSecret } from "@/lib/cron-auth.server";

export const Route = createFileRoute("/api/public/hooks/backup-diario")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const guard = requireCronSecret(request);
        if (guard) return guard;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: tenants } = await supabaseAdmin
          .from("tenants")
          .select("id")
          .in("status", ["trial", "active"]);

        let count = 0;
        for (const t of tenants ?? []) {
          try {
            await supabaseAdmin.functions.invoke("manage-backups", {
              body: { action: "create", tenant_id: t.id, tipo: "automatico" },
            });
            count++;
          } catch (e) {
            console.error("backup falhou", t.id, e);
          }
        }

        return Response.json({ ok: true, tenants: count });
      },
    },
  },
});
