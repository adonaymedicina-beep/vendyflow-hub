import { createFileRoute } from '@tanstack/react-router';
import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Webhook AbacatePay — recebe confirmação de pagamento Pix.
 * URL pública: https://vendyflow-hub.lovable.app/api/public/hooks/abacatepay
 *
 * Configure no painel AbacatePay > Webhooks com o secret salvo em
 * ABACATEPAY_WEBHOOK_SECRET. O AbacatePay envia o cabeçalho
 * `x-abacatepay-signature` com o HMAC-SHA256 do corpo bruto.
 */
export const Route = createFileRoute('/api/public/hooks/abacatepay')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.ABACATEPAY_WEBHOOK_SECRET;
        if (!secret) return new Response('Secret não configurado', { status: 500 });

        const rawBody = await request.text();
        const signature =
          request.headers.get('x-abacatepay-signature') ??
          request.headers.get('x-webhook-signature') ??
          '';

        const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
        const sigBuf = Buffer.from(signature);
        const expBuf = Buffer.from(expected);

        if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
          return new Response('Assinatura inválida', { status: 401 });
        }

        const payload = JSON.parse(rawBody) as {
          event?: string;
          data?: {
            id?: string;
            status?: string;
            externalId?: string;
            paidAt?: string;
          };
        };

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');

        // Log do evento
        await supabaseAdmin.from('payment_events').insert({
          provider: 'abacatepay',
          provider_event_id: payload.data?.id ?? null,
          event_type: payload.event ?? 'unknown',
          payload: payload as never,
        } as never);

        const status = payload.data?.status;
        const providerId = payload.data?.id;

        if (!providerId) return new Response('ok');

        if (status === 'PAID') {
          await supabaseAdmin
            .from('pagamentos_venda')
            .update({
              status: 'pago',
              paid_at: payload.data?.paidAt ?? new Date().toISOString(),
            } as never)
            .eq('provider_id', providerId);
        } else if (status === 'EXPIRED' || status === 'CANCELLED') {
          await supabaseAdmin
            .from('pagamentos_venda')
            .update({ status: status.toLowerCase() } as never)
            .eq('provider_id', providerId);
        }

        return new Response('ok');
      },
    },
  },
});
