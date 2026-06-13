import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

const PLAN_PRICES_CENTS = {
  starter: { mensal: 12990, anual: 124680 },
  pro: { mensal: 24990, anual: 239904 },
  emp: { mensal: 39990, anual: 383904 },
} as const;

type PlanKey = keyof typeof PLAN_PRICES_CENTS;
type Cycle = 'mensal' | 'anual';
type BillingCycle = 'monthly' | 'annual';

const customerSchema = z.object({
  name: z.string().trim().min(3).max(120),
  email: z.string().trim().email().max(160),
  taxId: z.string().trim().min(11).max(20), // CPF/CNPJ
  cellphone: z.string().trim().min(10).max(20),
});

const baseInput = z.object({
  plan: z.enum(['starter', 'pro', 'emp']),
  cycle: z.enum(['mensal', 'anual']),
  customer: customerSchema,
});

function getAmountCents(plan: PlanKey, cycle: Cycle) {
  return PLAN_PRICES_CENTS[plan][cycle];
}

function toBillingCycle(cycle: Cycle): BillingCycle {
  return cycle === 'anual' ? 'annual' : 'monthly';
}

async function getTenantId(supabase: any, userId: string): Promise<string> {
  const { data, error } = await supabase
    .from('tenant_members')
    .select('tenant_id')
    .eq('user_id', userId)
    .eq('ativo', true)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.tenant_id) throw new Error('Nenhum tenant ativo encontrado para o usuário');
  return data.tenant_id as string;
}

/** PIX embutido: cria QR Code e registra subscription pending */
export const createPixCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => baseInput.parse(d))
  .handler(async ({ data, context }) => {
    const apiKey = process.env.ABACATEPAY_API_KEY;
    if (!apiKey) throw new Error('ABACATEPAY_API_KEY não configurada');

    const tenantId = await getTenantId(context.supabase, context.userId);
    const amount = getAmountCents(data.plan, data.cycle);

    const { AbacatePayService } = await import('./abacatepay.server');
    const ap = new AbacatePayService(apiKey);
    const pix = await ap.createPixQrCode({
      amount,
      description: `Vendy360 · Plano ${data.plan} · ${data.cycle}`,
      customer: data.customer,
    });

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const billingCycle = toBillingCycle(data.cycle);
    const { error } = await supabaseAdmin.from('subscriptions').insert({
      tenant_id: tenantId,
      plan: data.plan,
      billing_cycle: billingCycle,
      status: 'trialing',
      price_cents: amount,
      payment_provider: 'abacatepay',
      abacatepay_charge_id: pix.id,
    });
    if (error) throw new Error(error.message);

    return {
      id: pix.id,
      brCode: pix.brCode,
      brCodeBase64: pix.brCodeBase64,
      expiresAt: pix.expiresAt,
      amount,
    };
  });

/** Polling do PIX */
export const checkPixCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const apiKey = process.env.ABACATEPAY_API_KEY;
    if (!apiKey) throw new Error('ABACATEPAY_API_KEY não configurada');
    const { AbacatePayService } = await import('./abacatepay.server');
    const ap = new AbacatePayService(apiKey);
    return ap.checkPixQrCode(data.id);
  });

/** Cartão: cria billing hospedado (retorna URL pra redirecionar) */
export const createCardCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => baseInput.parse(d))
  .handler(async ({ data, context }) => {
    const apiKey = process.env.ABACATEPAY_API_KEY;
    if (!apiKey) throw new Error('ABACATEPAY_API_KEY não configurada');

    const tenantId = await getTenantId(context.supabase, context.userId);
    const amount = getAmountCents(data.plan, data.cycle);
    const appUrl = process.env.APP_URL || 'https://vendy360.com.br';

    const { AbacatePayService } = await import('./abacatepay.server');
    const ap = new AbacatePayService(apiKey);
    const billing = await ap.createBilling({
      amount,
      description: `Vendy360 · Plano ${data.plan} · ${data.cycle}`,
      methods: ['CARD'],
      returnUrl: `${appUrl}/checkout?cancelled=1`,
      completionUrl: `${appUrl}/onboarding?paid=1`,
      customer: data.customer,
      externalId: `${tenantId}:${data.plan}:${data.cycle}`,
    });

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const billingCycle = toBillingCycle(data.cycle);
    const { error } = await supabaseAdmin.from('subscriptions').insert({
      tenant_id: tenantId,
      plan: data.plan,
      billing_cycle: billingCycle,
      status: 'trialing',
      price_cents: amount,
      payment_provider: 'abacatepay',
      abacatepay_charge_id: billing.id,
    });
    if (error) throw new Error(error.message);

    return { id: billing.id, url: billing.url };
  });
