/**
 * VENDY360-DOC — Cron: Recalcular CRM
 * Arquivo: src/routes/api/public/hooks/recalculate-crm.ts
 *
 * Recalcula agregados CRM (VIPs, recompra, etc.).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/recalculate-crm')({
  server: {
    handlers: {
      POST: async ({ request }) => {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get('Authorization');
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');

        const { data: tenants } = await supabaseAdmin
          .from('tenants')
          .select('id')
          .in('status', ['trial', 'active']);

        let processed = 0;
        for (const tenant of tenants ?? []) {
          const { data: clientes } = await supabaseAdmin
            .from('clientes')
            .select('id, ultima_compra, total_compras, vendas_count')
            .eq('tenant_id', tenant.id);

          for (const c of clientes ?? []) {
            const diasSemComprar = c.ultima_compra
              ? Math.floor((Date.now() - new Date(c.ultima_compra).getTime()) / 86400000)
              : 999;

            let segmento = 'novo';
            if (diasSemComprar > 60) segmento = 'inativo';
            else if ((c.total_compras ?? 0) >= 15000) segmento = 'premium';
            else if ((c.total_compras ?? 0) >= 5000) segmento = 'vip';
            else if ((c.vendas_count ?? 0) >= 2) segmento = 'recorrente';

            await supabaseAdmin.from('clientes').update({ segmento }).eq('id', c.id);

            if (segmento === 'inativo' || (segmento === 'vip' && diasSemComprar > 30)) {
              await supabaseAdmin.from('alertas_cliente').insert({
                tenant_id: tenant.id,
                cliente_id: c.id,
                titulo: segmento === 'vip' ? 'Cliente VIP em risco' : 'Cliente inativo',
                mensagem: `Sem comprar há ${diasSemComprar} dias`,
                resolvido: false,
              });
            }
            processed++;
          }
        }

        return Response.json({ ok: true, processed });
      },
    },
  },
});
