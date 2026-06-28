/**
 * VENDY360-DOC — Cron: Recalcular RFV
 * Arquivo: src/routes/api/public/hooks/recalculate-rfv.ts
 *
 * Recalcula segmentação RFV de clientes.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/recalculate-rfv')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cronSecret = process.env.CRON_SECRET;
        const authHeader = request.headers.get('Authorization');
        if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');

        const { data: tenants } = await supabaseAdmin
          .from('tenants')
          .select('id')
          .in('status', ['trial', 'active']);

        let processed = 0;
        const errors: string[] = [];

        for (const tenant of tenants ?? []) {
          const { error } = await supabaseAdmin.rpc('recalc_rfv_tenant' as any, {
            _tenant_id: tenant.id,
          });
          if (error) errors.push(`${tenant.id}: ${error.message}`);
          else processed++;
        }

        return Response.json({ ok: true, tenants_processed: processed, errors });
      },
    },
  },
});
