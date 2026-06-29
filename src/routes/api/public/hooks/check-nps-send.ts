/**
 * VENDY360-DOC — Cron: Envio de NPS
 * Arquivo: src/routes/api/public/hooks/check-nps-send.ts
 *
 * Dispara envio de pesquisas NPS pendentes.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/check-nps-send')({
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

        const start = new Date(); start.setDate(start.getDate() - 2); start.setHours(0, 0, 0, 0);
        const end = new Date(start); end.setHours(23, 59, 59, 999);

        const { data: vendas } = await supabaseAdmin
          .from('vendas')
          .select('id, tenant_id, cliente_id, clientes(nome, whatsapp)')
          .eq('status', 'finalizada')
          .neq('status', 'cancelada')
          .gte('created_at', start.toISOString())
          .lte('created_at', end.toISOString())
          .not('cliente_id', 'is', null);

        let sent = 0;
        for (const v of vendas ?? []) {
          const cli = v.clientes as any;
          if (!cli?.whatsapp) continue;

          // Evitar duplicado
          const { data: existente } = await supabaseAdmin
            .from('nps_respostas')
            .select('id')
            .eq('venda_id', v.id)
            .maybeSingle();
          if (existente) continue;

          const token = crypto.randomUUID();
          await supabaseAdmin.from('nps_respostas').insert({
            tenant_id: v.tenant_id,
            venda_id: v.id,
            cliente_id: v.cliente_id,
            token,
            nota: 0,
          });

          await supabaseAdmin.from('fila_mensagens').insert({
            tenant_id: v.tenant_id,
            cliente_id: v.cliente_id,
            telefone: cli.whatsapp,
            mensagem: `Olá ${cli.nome}! Como foi sua experiência na loja? Avalie em 1 minuto: ${appUrl}/nps/${token}`,
            prioridade: 5,
            status: 'pendente',
            agendado_para: nowIso,
          });
          sent++;
        }

        return Response.json({ ok: true, sent });
      },
    },
  },
});
