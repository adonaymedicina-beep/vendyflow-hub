/**
 * Cron legado: envio de NPS.
 *
 * DESATIVADO. A pesquisa NPS agora é uma automação normal (gatilho "nps"),
 * gerada por fn_executar_automacoes e enviada pela fila — respeitando opt-out,
 * horário, limite diário e o que o lojista ligou/desligou em Automações.
 * Este endpoint não envia mais nada, para evitar mensagens duplicadas.
 */
import { createFileRoute } from "@tanstack/react-router";
import { requireCronSecret } from "@/lib/cron-auth.server";

export const Route = createFileRoute("/api/public/hooks/check-nps-send")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const guard = requireCronSecret(request);
        if (guard) return guard;
        return Response.json({
          ok: true,
          deprecated: true,
          message: "NPS agora é enviado pela automação 'nps' (fila de mensagens).",
        });
      },
    },
  },
});
