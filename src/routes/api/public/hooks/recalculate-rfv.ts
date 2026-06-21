import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/recalculate-rfv')({
  server: {
    handlers: {
      POST: async () => {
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
