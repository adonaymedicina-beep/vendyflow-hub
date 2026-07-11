/**
 * VENDY360-DOC — Cron: Recalcular classificação de estoque
 * Arquivo: src/routes/api/public/hooks/recalculate-stock.ts
 *
 * Endpoint público chamado pelo pg_cron. Autentica com CRON_SECRET e delega
 * o cálculo a UMA RPC agregada (`recalc_estoque_classificacao`) que roda
 * como um único INSERT ... SELECT ... ON CONFLICT — sem loops N+1.
 *
 * A regra correta soma `itens_venda.quantidade` (não conta linhas) e ignora
 * `vendas.status = 'cancelada'`. A coluna de estoque é `produto_variantes.estoque`
 * (o antigo código lia `variantes_produto.estoque_atual`, tabela/coluna que
 * não refletem o modelo real).
 */

import { createFileRoute } from '@tanstack/react-router';
import { requireCronSecret } from '@/lib/cron-auth.server';

export const Route = createFileRoute('/api/public/hooks/recalculate-stock')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const guard = requireCronSecret(request);
        if (guard) return guard;

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');

        const { data, error } = await supabaseAdmin.rpc(
          'recalc_estoque_classificacao' as never,
        );

        if (error) {
          console.error('recalc_estoque_classificacao failed:', error);
          return Response.json(
            { ok: false, error: error.message },
            { status: 500 },
          );
        }

        return Response.json({ ok: true, processed: Number(data ?? 0) });
      },
    },
  },
});
