/**
 * VENDY360-DOC — Cron: Auto-cancelar tenants
 * Arquivo: src/routes/api/public/hooks/auto-cancel.ts
 *
 * Cancela tenants em atraso conforme política.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/auto-cancel')({
  server: {
    handlers: {
      POST: async ({ request }) => {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get('Authorization');
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const appUrl = process.env.APP_URL ?? 'https://vendyflow-hub.lovable.app';
        const nowIso = new Date().toISOString();

        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const { data: toCancel } = await supabaseAdmin
          .from('subscriptions')
          .select('id, tenant_id, tenants(whatsapp_phone)')
          .eq('status', 'past_due')
          .lt('updated_at', sevenDaysAgo.toISOString());

        for (const sub of toCancel ?? []) {
          if (!sub.tenant_id) continue;
          await supabaseAdmin
            .from('tenants')
            .update({ status: 'canceled', deleted_at: nowIso })
            .eq('id', sub.tenant_id);

          await supabaseAdmin
            .from('subscriptions')
            .update({ status: 'canceled', canceled_at: nowIso })
            .eq('id', sub.id);

          const phone = (sub.tenants as any)?.whatsapp_phone;
          if (phone) {
            await supabaseAdmin.from('fila_mensagens').insert({
              tenant_id: sub.tenant_id,
              telefone: phone,
              mensagem: `Sua assinatura Vendy360 foi cancelada. Seus dados ficam guardados por 30 dias. Para reativar: ${appUrl}`,
              prioridade: 1,
              status: 'pendente',
              agendado_para: nowIso,
            });
          }
          await supabaseAdmin.from('audit_logs').insert({
            tenant_id: sub.tenant_id,
            action: 'auto_canceled',
          });
        }

        return Response.json({ ok: true, processed: toCancel?.length ?? 0 });
      },
    },
  },
});
