/**
 * VENDY360-DOC — Cron: Cobranças vencendo
 * Arquivo: src/routes/api/public/hooks/check-payment-due.ts
 *
 * Notifica clientes sobre cobranças próximas do vencimento.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/check-payment-due')({
  server: {
    handlers: {
      POST: async ({ request }) => {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get('Authorization');
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const nowIso = new Date().toISOString();

        const { data: overdue } = await supabaseAdmin
          .from('subscriptions')
          .select('id, tenant_id, current_period_end, tenants(whatsapp_phone)')
          .eq('status', 'active')
          .lt('current_period_end', nowIso);

        for (const sub of overdue ?? []) {
          if (!sub.tenant_id) continue;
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
