/**
 * VENDY360-DOC — Webhook de Pagamentos
 * Arquivo: src/routes/api/public/payments/webhook.ts
 *
 * Recebe callbacks da gateway (Stripe/Asaas) e atualiza assinaturas. Verifica assinatura HMAC.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from '@tanstack/react-router';
import type { StripeEnv } from '@/lib/stripe.server';

// Mapa de preços avulsos (one-time) → plano + ciclo + duração de acesso
const ONCE_PRICES: Record<string, { plan: string; cycle: 'monthly' | 'annual'; days: number }> = {
  starter_monthly_once: { plan: 'starter', cycle: 'monthly', days: 30 },
  starter_annual_once: { plan: 'starter', cycle: 'annual', days: 365 },
  pro_monthly_once: { plan: 'pro', cycle: 'monthly', days: 30 },
  pro_annual_once: { plan: 'pro', cycle: 'annual', days: 365 },
  emp_monthly_once: { plan: 'emp', cycle: 'monthly', days: 30 },
  emp_annual_once: { plan: 'emp', cycle: 'annual', days: 365 },
};

// Compat: preços recorrentes antigos (caso ainda haja assinaturas Stripe ativas)
const PLAN_BY_PRICE: Record<string, { plan: string; cycle: 'monthly' | 'annual' }> = {
  starter_monthly: { plan: 'starter', cycle: 'monthly' },
  starter_annual: { plan: 'starter', cycle: 'annual' },
  pro_monthly: { plan: 'pro', cycle: 'monthly' },
  pro_annual: { plan: 'pro', cycle: 'annual' },
  emp_monthly: { plan: 'emp', cycle: 'monthly' },
  emp_annual: { plan: 'emp', cycle: 'annual' },
};

async function resolveTenantId(supabaseAdmin: any, userId: string | undefined): Promise<string | null> {
  if (!userId) return null;
  const { data } = await supabaseAdmin
    .from('tenant_members')
    .select('tenant_id')
    .eq('user_id', userId)
    .eq('ativo', true)
    .limit(1)
    .maybeSingle();
  return data?.tenant_id ?? null;
}

// Pagamento avulso confirmado → libera acesso por N dias.
// Pix é assíncrono; o evento `checkout.session.completed` só dispara quando o Pix é pago.
async function handleCheckoutSessionCompleted(session: any, env: StripeEnv) {
  // Apenas modo "payment" (avulso). Assinaturas recorrentes seguem o fluxo de subscription.*
  if (session.mode !== 'payment') return;
  if (session.payment_status !== 'paid') return;

  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { createStripeClient } = await import('@/lib/stripe.server');
  const stripe = createStripeClient(env);

  const userId = session.metadata?.userId as string | undefined;
  if (!userId) {
    console.warn('checkout.session.completed sem userId no metadata');
    return;
  }

  // Resolve o preço comprado via line_items
  const lineItems = await stripe.checkout.sessions.listLineItems(session.id, {
    limit: 1,
    expand: ['data.price'],
  });
  const li = lineItems.data?.[0];
  const price: any = li?.price;
  const priceId: string | undefined =
    price?.lookup_key || price?.metadata?.lovable_external_id || price?.id;

  const meta = priceId ? ONCE_PRICES[priceId] : undefined;
  if (!meta) {
    console.warn('Preço avulso desconhecido:', priceId);
    return;
  }

  const now = new Date();
  const periodEnd = new Date(now.getTime() + meta.days * 24 * 60 * 60 * 1000);
  const tenantId = await resolveTenantId(supabaseAdmin, userId);

  await supabaseAdmin.from('subscriptions').upsert(
    {
      user_id: userId,
      tenant_id: tenantId,
      stripe_subscription_id: `once_${session.id}`,
      stripe_customer_id: session.customer ?? null,
      product_id: price?.product ?? null,
      price_id: priceId,
      plan: meta.plan,
      billing_cycle: meta.cycle,
      status: 'active',
      price_cents: li?.amount_total ?? price?.unit_amount ?? 0,
      payment_provider: 'stripe',
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString(),
      cancel_at_period_end: true, // não renova automaticamente
      environment: env,
      updated_at: now.toISOString(),
    } as any,
    { onConflict: 'stripe_subscription_id' },
  );
}

async function handleSubscriptionUpsert(subscription: any, env: StripeEnv) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const userId = subscription.metadata?.userId as string | undefined;
  const item = subscription.items?.data?.[0];
  const priceId =
    item?.price?.lookup_key ||
    item?.price?.metadata?.lovable_external_id ||
    item?.price?.id;
  const productId = item?.price?.product;
  const periodStart = item?.current_period_start ?? subscription.current_period_start;
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;
  const planMeta = priceId ? PLAN_BY_PRICE[priceId] : undefined;
  const tenantId = await resolveTenantId(supabaseAdmin, userId);

  await supabaseAdmin.from('subscriptions').upsert(
    {
      user_id: userId ?? null,
      tenant_id: tenantId,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer,
      product_id: productId,
      price_id: priceId,
      plan: planMeta?.plan ?? null,
      billing_cycle: planMeta?.cycle ?? 'monthly',
      status: subscription.status,
      price_cents: item?.price?.unit_amount ?? 0,
      payment_provider: 'stripe',
      current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: subscription.cancel_at_period_end || false,
      environment: env,
      updated_at: new Date().toISOString(),
    } as any,
    { onConflict: 'stripe_subscription_id' },
  );
}

async function handleSubscriptionDeleted(subscription: any, env: StripeEnv) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  await supabaseAdmin
    .from('subscriptions')
    .update({
      status: 'canceled',
      canceled_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as any)
    .eq('stripe_subscription_id', subscription.id)
    .eq('environment', env);
}

async function handleWebhook(req: Request, env: StripeEnv) {
  const { verifyWebhook } = await import('@/lib/stripe.server');
  const event = await verifyWebhook(req, env);

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      await handleCheckoutSessionCompleted(event.data.object, env);
      break;
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
      await handleSubscriptionUpsert(event.data.object, env);
      break;
    case 'customer.subscription.deleted':
      await handleSubscriptionDeleted(event.data.object, env);
      break;
    default:
      console.log('Unhandled event:', event.type);
  }
}

async function handleAbacatepayWebhook(req: Request) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const rawBody = await req.text();
  const signature = req.headers.get('x-abacatepay-signature');
  const secret = process.env.ABACATEPAY_WEBHOOK_SECRET;

  if (!secret || !signature || !(await verifyAbacatepaySignature(secret, rawBody, signature))) {
    return new Response('Invalid signature', { status: 401 });
  }

  const body = JSON.parse(rawBody);

  // Evento de pagamento confirmado
  if (body.event === 'BILLING.PAID' || body.event === 'charge.confirmed') {
    const externalId = body.data?.metadata?.userId as string | undefined;
    const tenantId = body.data?.metadata?.tenantId as string | undefined;
    if (!externalId && !tenantId) return;

    const now = new Date();
    const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    await supabaseAdmin.from('subscriptions').upsert(
      {
        user_id: externalId ?? null,
        tenant_id: tenantId ?? null,
        stripe_subscription_id: `abacatepay_${body.data?.id ?? now.getTime()}`,
        plan: body.data?.metadata?.plan ?? 'starter',
        billing_cycle: 'monthly',
        status: 'active',
        payment_provider: 'abacatepay',
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
        cancel_at_period_end: false,
        updated_at: now.toISOString(),
      } as any,
      { onConflict: 'stripe_subscription_id' },
    );
  }

  // Evento de cobrança cancelada/expirada
  if (body.event === 'BILLING.CANCELLED' || body.event === 'charge.expired') {
    const subId = `abacatepay_${body.data?.id}`;
    await supabaseAdmin
      .from('subscriptions')
      .update({
        status: 'canceled',
        canceled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as any)
      .eq('stripe_subscription_id', subId);
  }
}

async function verifyAbacatepaySignature(secret: string, body: string, signature: string) {
  const normalizedSignature = signature.replace(/^sha256=/i, '').trim();
  if (!/^[a-f0-9]+$/i.test(normalizedSignature) || normalizedSignature.length % 2 !== 0) {
    return false;
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const signatureBytes = new Uint8Array(
    normalizedSignature.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16)),
  );

  return crypto.subtle.verify('HMAC', key, signatureBytes, encoder.encode(body));
}

export const Route = createFileRoute('/api/public/payments/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        const gateway = url.searchParams.get('gateway');

        if (gateway === 'abacatepay') {
          try {
            await handleAbacatepayWebhook(request);
            return Response.json({ received: true });
          } catch (e) {
            console.error('Abacatepay webhook error:', e);
            return new Response('Webhook error', { status: 400 });
          }
        }

        const rawEnv = url.searchParams.get('env');
        if (rawEnv !== 'sandbox' && rawEnv !== 'live') {
          return Response.json({ received: true, ignored: 'invalid env' });
        }
        const env: StripeEnv = rawEnv;
        try {
          await handleWebhook(request, env);
          return Response.json({ received: true });
        } catch (e) {
          console.error('Webhook error:', e);
          return new Response('Webhook error', { status: 400 });
        }
      },
    },
  },
});

