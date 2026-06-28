/**
 * VENDY360-DOC — Cron: Resetar cotas IA
 * Arquivo: src/routes/api/public/hooks/reset-cotas-ia.ts
 *
 * Reinicia cotas mensais de uso de IA por tenant.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";

// Cron: reseta consumo no início de cada mês criando nova linha de cota
// para cada loja ativa, copiando os limites configurados do mês anterior.
export const Route = createFileRoute("/api/public/hooks/reset-cotas-ia")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cronSecret = process.env.CRON_SECRET;
        const authHeader = request.headers.get("Authorization");
        if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const hoje = new Date();
        const mesAtual = new Date(hoje.getFullYear(), hoje.getMonth(), 1)
          .toISOString()
          .slice(0, 10);

        const { data: lojas, error: lojasErr } = await supabaseAdmin
          .from("lojas")
          .select("id, tenant_id")
          .eq("ativa", true);
        if (lojasErr) return Response.json({ error: lojasErr.message }, { status: 500 });

        let criadas = 0;
        for (const loja of lojas ?? []) {
          const { data: ultima } = await supabaseAdmin
            .from("loja_cotas_ia")
            .select("cota_mensagens, cota_custo_brl")
            .eq("loja_id", loja.id)
            .order("mes_ref", { ascending: false })
            .limit(1)
            .maybeSingle();

          const { error } = await supabaseAdmin.from("loja_cotas_ia").insert({
            tenant_id: loja.tenant_id,
            loja_id: loja.id,
            mes_ref: mesAtual,
            cota_mensagens: ultima?.cota_mensagens ?? 3000,
            cota_custo_brl: ultima?.cota_custo_brl ?? 50,
          });
          // ignore unique violation (already exists)
          if (!error) criadas++;
        }

        return Response.json({ ok: true, criadas, mes: mesAtual });
      },
    },
  },
});
