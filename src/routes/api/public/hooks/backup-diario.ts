import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/backup-diario')({
  server: {
    handlers: {
      POST: async () => {
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');

        const { data: tenants } = await supabaseAdmin
          .from('tenants')
          .select('id')
          .in('status', ['trial', 'active']);

        let count = 0;
        for (const t of tenants ?? []) {
          try {
            await supabaseAdmin.functions.invoke('manage-backups', {
              body: { action: 'create', tenant_id: t.id, tipo: 'automatico' },
            });
            count++;
          } catch (e) {
            console.error('backup falhou', t.id, e);
          }
        }

        return Response.json({ ok: true, tenants: count });
      },
    },
  },
});
