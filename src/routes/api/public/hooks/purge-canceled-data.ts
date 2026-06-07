import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/purge-canceled-data')({
  server: {
    handlers: {
      POST: async () => {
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
