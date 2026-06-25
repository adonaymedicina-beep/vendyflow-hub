/**
 * VENDY360-DOC — Cron: Expiração de trial
 * Arquivo: src/routes/api/public/hooks/check-trial-expiry.ts
 *
 * Avisos D-3/D-1 via WhatsApp/Email para tenants em trial.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/check-trial-expiry')({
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

        // 0) Avisos PRÉ-expiração (D-3 e D-1) — exigência CDC boa-fé
        for (const dayAhead of [3, 1]) {
          const start = new Date();
          start.setDate(start.getDate() + dayAhead);
          start.setHours(0, 0, 0, 0);
          const end = new Date(start);
          end.setHours(23, 59, 59, 999);

          const { data: avisos } = await supabaseAdmin
            .from('tenants')
            .select('id, whatsapp_phone, store_name')
            .eq('status', 'trial')
            .gte('trial_ends_at', start.toISOString())
            .lte('trial_ends_at', end.toISOString())
            .is('deleted_at', null);

          const msg = dayAhead === 3
            ? `Olá! Faltam 3 dias para terminar seu teste do Vendy360. Assine e mantenha tudo funcionando: `
            : `Atenção! Seu teste termina AMANHÃ. Garanta sua loja: `;

          for (const t of avisos ?? []) {
            if (!t.whatsapp_phone) continue;
            await supabaseAdmin.from('fila_mensagens').insert({
              tenant_id: t.id,
              telefone: t.whatsapp_phone,
              mensagem: msg + `${appUrl}/checkout`,
              prioridade: 2,
              status: 'pendente',
              agendado_para: nowIso,
            });
          }
        }

        // 1) Expirar trials ativos
        const { data: expired } = await supabaseAdmin
          .from('tenants')
          .select('id, store_name, whatsapp_phone')
          .eq('status', 'trial')
          .lt('trial_ends_at', nowIso)
          .is('deleted_at', null);

        let processed = 0;
        for (const t of expired ?? []) {
          await supabaseAdmin.from('tenants').update({ status: 'suspended' }).eq('id', t.id);
          if (t.whatsapp_phone) {
            await supabaseAdmin.from('fila_mensagens').insert({
              tenant_id: t.id,
              telefone: t.whatsapp_phone,
              mensagem: `Olá! Seu período de teste do Vendy360 expirou. Assine agora e continue com todos os seus dados: ${appUrl}/cadastro`,
              prioridade: 1,
              status: 'pendente',
              agendado_para: nowIso,
            });
          }
          await supabaseAdmin.from('audit_logs').insert({
            tenant_id: t.id,
            action: 'trial_expired',
            details: { store_name: t.store_name },
          });
          processed++;
        }

        // 2) Follow-ups D1-D7
        const followMessages: Record<number, string> = {
          1: 'Que saudade! Seu teste do Vendy360 acabou. Planos a partir de R$149/mês. Assine: ',
          2: 'Vendy360 aqui! Você tinha tudo funcionando. Que tal continuar? ',
          3: 'Pode nos contar o que faltou? Seu feedback é importante: ',
          5: 'Oferta especial: assine agora e ganhe 1 semana extra grátis! ',
          7: 'Último aviso: seus dados ficam guardados por mais alguns dias. Não perca: ',
        };

        for (const day of [1, 2, 3, 5, 7]) {
          const start = new Date();
          start.setDate(start.getDate() - day);
          start.setHours(0, 0, 0, 0);
          const end = new Date(start);
          end.setHours(23, 59, 59, 999);

          const { data: followUps } = await supabaseAdmin
            .from('tenants')
            .select('id, whatsapp_phone')
            .eq('status', 'suspended')
            .gte('trial_ends_at', start.toISOString())
            .lte('trial_ends_at', end.toISOString());

          for (const t of followUps ?? []) {
            if (!t.whatsapp_phone) continue;
            await supabaseAdmin.from('fila_mensagens').insert({
              tenant_id: t.id,
              telefone: t.whatsapp_phone,
              mensagem: followMessages[day] + appUrl,
              prioridade: 5,
              status: 'pendente',
              agendado_para: nowIso,
            });
          }
        }

        return Response.json({ ok: true, processed });
      },
    },
  },
});
