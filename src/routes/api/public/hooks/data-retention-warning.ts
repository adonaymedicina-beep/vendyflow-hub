/**
 * VENDY360-DOC — Cron: Aviso de retenção
 * Arquivo: src/routes/api/public/hooks/data-retention-warning.ts
 *
 * Notifica antes da purga de dados de tenants cancelados.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/data-retention-warning')({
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

        const d25 = new Date(); d25.setDate(d25.getDate() - 25);
        const d26 = new Date(); d26.setDate(d26.getDate() - 26);

        const { data: warning } = await supabaseAdmin
          .from('tenants')
          .select('id, whatsapp_phone')
          .eq('status', 'canceled')
          .gte('deleted_at', d26.toISOString())
          .lte('deleted_at', d25.toISOString());

        for (const t of warning ?? []) {
          if (!t.whatsapp_phone) continue;
          await supabaseAdmin.from('fila_mensagens').insert({
            tenant_id: t.id,
            telefone: t.whatsapp_phone,
            mensagem: `Atenção! Os dados da sua loja no Vendy360 serão apagados em 5 dias. Para recuperar, reative: ${appUrl}`,
            prioridade: 1,
            status: 'pendente',
            agendado_para: nowIso,
          });
        }

        return Response.json({ ok: true, warned: warning?.length ?? 0 });
      },
    },
  },
});
