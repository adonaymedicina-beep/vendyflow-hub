import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/hooks/abacatepay')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.ABACATEPAY_WEBHOOK_SECRET;
        if (!secret) return new Response('Missing webhook secret', { status: 500 });

        const signature = request.headers.get('x-webhook-signature') || '';
        const body = await request.text();

        const { AbacatePayService } = await import('@/lib/abacatepay.server');
        const ap = new AbacatePayService(process.env.ABACATEPAY_API_KEY || 'unused');
        const ok = await ap.verifyWebhookSignature(body, signature, secret);
        if (!ok) return new Response('Invalid signature', { status: 401 });

        let payload: any;
        try {
          payload = JSON.parse(body);
        } catch {
          return new Response('Bad JSON', { status: 400 });
        }

        const event = payload?.event || payload?.type;
        const chargeId =
          payload?.data?.pixQrCode?.id ||
          payload?.data?.billing?.id ||
          payload?.data?.id;

        if (!chargeId) return new Response('No charge id', { status: 400 });

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');

        const isPaid = event === 'billing.paid' || event === 'pixQrCode.paid' || payload?.data?.status === 'PAID';
        const isFailed = event === 'billing.failed' || payload?.data?.status === 'EXPIRED' || payload?.data?.status === 'CANCELLED';

        if (isPaid) {
          const now = new Date();
          const periodEnd = new Date(now);
          // tentar deduzir cycle pelo registro
          const { data: sub } = await supabaseAdmin
            .from('subscriptions')
            .select('id, billing_cycle')
            .eq('abacatepay_charge_id', chargeId)
            .maybeSingle();
          if (sub) {
            if (sub.billing_cycle === 'annual' || sub.billing_cycle === 'anual') periodEnd.setFullYear(periodEnd.getFullYear() + 1);
            else periodEnd.setMonth(periodEnd.getMonth() + 1);
            await supabaseAdmin
              .from('subscriptions')
              .update({
                status: 'active',
                current_period_start: now.toISOString(),
                current_period_end: periodEnd.toISOString(),
              })
              .eq('id', sub.id);
          }
        } else if (isFailed) {
          await supabaseAdmin
            .from('subscriptions')
            .update({ status: 'canceled', canceled_at: new Date().toISOString() })
            .eq('abacatepay_charge_id', chargeId);
        }

        return new Response('ok');
      },
    },
  },
});
