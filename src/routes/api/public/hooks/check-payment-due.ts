import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/check-payment-due')({
  server: {
    handlers: {
      POST: async () => {
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const nowIso = new Date().toISOString();

        const { data: overdue } = await supabaseAdmin
          .from('subscriptions')
          .select('id, tenant_id, current_period_end, tenants(whatsapp_phone)')
          .eq('status', 'active')
          .lt('current_period_end', nowIso);

        for (const sub of overdue ?? []) {
          await supabaseAdmin.from('subscriptions').update({ status: 'past_due' }).eq('id', sub.id);
          const tenantPhone = (sub.tenants as any)?.whatsapp_phone;
          if (tenantPhone) {
            await supabaseAdmin.from('fila_mensagens').insert({
              tenant_id: sub.tenant_id,
              telefone: tenantPhone,
              mensagem: 'Seu pagamento do Vendy360 está pendente. Regularize para não perder o acesso.',
              prioridade: 1,
              status: 'pendente',
              agendado_para: nowIso,
            });
          }
          await supabaseAdmin.from('audit_logs').insert({
            tenant_id: sub.tenant_id,
            action: 'subscription_past_due',
          });
        }

        return Response.json({ ok: true, processed: overdue?.length ?? 0 });
      },
    },
  },
});
