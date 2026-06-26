/**
 * VENDY360-DOC — Cron: Purga LGPD
 * Arquivo: src/routes/api/public/hooks/purge-canceled-data.ts
 *
 * Remove dados de tenants cancelados após período de retenção.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/purge-canceled-data')({
  server: {
    handlers: {
      POST: async ({ request }) => {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get('Authorization');
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const { data: toPurge } = await supabaseAdmin
          .from('tenants')
          .select('id, store_name')
          .eq('status', 'canceled')
          .lt('deleted_at', thirtyDaysAgo.toISOString())
          .not('deleted_at', 'is', null);

        for (const tenant of toPurge ?? []) {
          await supabaseAdmin.from('tenants').delete().eq('id', tenant.id);
          await supabaseAdmin.from('audit_logs').insert({
            tenant_id: null,
            action: 'tenant_purged',
            details: { tenant_id: tenant.id, store_name: tenant.store_name },
          });
        }

        return Response.json({ ok: true, purged: toPurge?.length ?? 0 });
      },
    },
  },
});
