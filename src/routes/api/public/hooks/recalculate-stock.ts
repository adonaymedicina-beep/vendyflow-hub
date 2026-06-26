/**
 * VENDY360-DOC — Cron: Recalcular Estoque
 * Arquivo: src/routes/api/public/hooks/recalculate-stock.ts
 *
 * Recalcula saldos de estoque por loja.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/recalculate-stock')({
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
        const trintaDias = new Date();
        trintaDias.setDate(trintaDias.getDate() - 30);

        for (const tenant of tenants ?? []) {
          const { data: produtos } = await supabaseAdmin
            .from('produtos')
            .select('id, nome')
            .eq('tenant_id', tenant.id);

          for (const p of produtos ?? []) {
            // estoque atual
            const { data: variantes } = await supabaseAdmin
              .from('variantes_produto')
              .select('estoque_atual')
              .eq('produto_id', p.id);
            const estoqueAtual = (variantes ?? []).reduce(
              (s: number, v: any) => s + (v.estoque_atual ?? 0),
              0
            );

            // vendas últimos 30 dias
            const { count: vendas30d } = await supabaseAdmin
              .from('itens_venda')
              .select('id', { count: 'exact', head: true })
              .eq('produto_id', p.id)
              .gte('created_at', trintaDias.toISOString());

            const v30 = vendas30d ?? 0;
            let recomendacao = 'manter';
            let classificacao = 'normal';
            let justificativa = '';

            if (v30 === 0 && estoqueAtual > 0) {
              classificacao = 'parado';
              recomendacao = 'liquidar';
              justificativa = 'Sem vendas há 30 dias';
            } else if (v30 > 0 && estoqueAtual <= v30 / 4) {
              classificacao = 'critico';
              recomendacao = 'repor_urgente';
              justificativa = `Estoque baixo (${estoqueAtual}) vs ${v30} vendas em 30d`;
            } else if (v30 >= 10 && estoqueAtual > v30 * 2) {
              classificacao = 'oportunidade';
              recomendacao = 'promover';
              justificativa = `Alta demanda (${v30}/mês) e estoque saudável`;
            } else if (v30 > 0 && estoqueAtual / v30 > 6) {
              classificacao = 'lento';
              recomendacao = 'liquidar';
              justificativa = `Giro lento: ${(estoqueAtual / v30).toFixed(1)} meses de estoque`;
            }

            const giro = v30 > 0 ? Math.round((estoqueAtual / v30) * 30) : 999;

            await supabaseAdmin
              .from('estoque_classificacao')
              .upsert(
                {
                  tenant_id: tenant.id,
                  produto_id: p.id,
                  classificacao,
                  recomendacao,
                  justificativa,
                  giro_dias: giro,
                  estoque_atual: estoqueAtual,
                  vendas_30d: v30,
                  calculado_em: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'tenant_id,produto_id' }
              );
            processed++;
          }
        }

        return Response.json({ ok: true, processed });
      },
    },
  },
});
