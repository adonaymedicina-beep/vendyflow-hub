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

import { createFileRoute } from "@tanstack/react-router";
import type { StripeEnv } from "@/lib/stripe.server";

// Reporter server-side: mantém console.error (aparece nos logs do worker)
// e grava a falha em app_errors via supabaseAdmin. Nunca derruba o webhook.
async function reportError(
  contexto: string,
  err: unknown,
  extra?: Record<string, unknown>,
): Promise<void> {
  // eslint-disable-next-line no-console
  console.error(`[${contexto}]`, err, extra ?? "");
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const base = err instanceof Error ? err.message : typeof err === "string" ? err : "";
    let message = base || "unknown error";
    if (extra && Object.keys(extra).length > 0) {
      try {
        message = `${message} | extra=${JSON.stringify(extra)}`;
      } catch {
        /* noop */
      }
    }
    await supabaseAdmin.from("app_errors").insert({
      context: contexto.slice(0, 200),
      message: message.slice(0, 2000),
      stack: err instanceof Error ? (err.stack?.slice(0, 8000) ?? null) : null,
    });
  } catch {
    /* nunca deixe o report derrubar o webhook */
  }
}

// Mapa de preços avulsos (one-time) → plano + ciclo + duração de acesso
const ONCE_PRICES: Record<string, { plan: string; cycle: "monthly" | "annual"; days: number }> = {
  basico_mensal: { plan: "basico", cycle: "monthly", days: 30 },
  basico_anual: { plan: "basico", cycle: "annual", days: 365 },
  starter_monthly_once: { plan: "starter", cycle: "monthly", days: 30 },
  starter_annual_once: { plan: "starter", cycle: "annual", days: 365 },
  pro_monthly_once: { plan: "profissional", cycle: "monthly", days: 30 },
  pro_annual_once: { plan: "profissional", cycle: "annual", days: 365 },
  emp_monthly_once: { plan: "empresarial", cycle: "monthly", days: 30 },
  emp_annual_once: { plan: "empresarial", cycle: "annual", days: 365 },
};

// Compat: preços recorrentes antigos (caso ainda haja assinaturas Stripe ativas)
const PLAN_BY_PRICE: Record<string, { plan: string; cycle: "monthly" | "annual" }> = {
  basico_mensal: { plan: "basico", cycle: "monthly" },
  basico_anual: { plan: "basico", cycle: "annual" },
  starter_monthly: { plan: "starter", cycle: "monthly" },
  starter_annual: { plan: "starter", cycle: "annual" },
  pro_monthly: { plan: "profissional", cycle: "monthly" },
  pro_annual: { plan: "profissional", cycle: "annual" },
  emp_monthly: { plan: "empresarial", cycle: "monthly" },
  emp_annual: { plan: "empresarial", cycle: "annual" },
};

async function resolveTenantId(
  supabaseAdmin: any,
  userId: string | undefined,
  metadataTenantId?: string,
): Promise<string | null> {
  if (metadataTenantId && userId) {
    const { data } = await supabaseAdmin
      .from("tenant_members")
      .select("tenant_id")
      .eq("user_id", userId)
      .eq("tenant_id", metadataTenantId)
      .eq("ativo", true)
      .maybeSingle();
    if (data?.tenant_id) return data.tenant_id;
    console.warn("metadata.tenantId não confere com tenant_members", { userId, metadataTenantId });
  }

  if (!userId) return null;

  const { data: rows } = await supabaseAdmin
    .from("tenant_members")
    .select("tenant_id, created_at")
    .eq("user_id", userId)
    .eq("ativo", true)
    .order("created_at", { ascending: true })
    .limit(2);

  if (!rows?.length) return null;
  if (rows.length > 1) {
    void reportError(
      "payments.webhook.tenant_ambiguo",
      new Error("Usuário em múltiplos tenants sem metadata.tenantId — pagamento não aplicado"),
      { userId },
    );
    return null;
  }
  return rows[0].tenant_id;
}

// Pagamento avulso confirmado → libera acesso por N dias.
// Pix é assíncrono; o evento `checkout.session.completed` só dispara quando o Pix é pago.
async function handleCheckoutSessionCompleted(session: any, env: StripeEnv) {
  // Apenas modo "payment" (avulso). Assinaturas recorrentes seguem o fluxo de subscription.*
  if (session.mode !== "payment") return;
  if (session.payment_status !== "paid") return;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { createStripeClient } = await import("@/lib/stripe.server");
  const stripe = createStripeClient(env);

  const userId = session.metadata?.userId as string | undefined;
  if (!userId) {
    console.warn("checkout.session.completed sem userId no metadata");
    return;
  }

  // Resolve o preço comprado via line_items
  const lineItems = await stripe.checkout.sessions.listLineItems(session.id, {
    limit: 1,
    expand: ["data.price"],
  });
  const li = lineItems.data?.[0];
  const price: any = li?.price;
  const priceId: string | undefined =
    price?.lookup_key || price?.metadata?.lovable_external_id || price?.id;

  const meta = priceId ? ONCE_PRICES[priceId] : undefined;
  if (!meta) {
    console.warn("Preço avulso desconhecido:", priceId);
    return;
  }

  const now = new Date();
  const periodEnd = new Date(now.getTime() + meta.days * 24 * 60 * 60 * 1000);
  const tenantId = await resolveTenantId(supabaseAdmin, userId, session.metadata?.tenantId);

  await supabaseAdmin.from("subscriptions").upsert(
    {
      user_id: userId,
      tenant_id: tenantId,
      stripe_subscription_id: `once_${session.id}`,
      stripe_customer_id: session.customer ?? null,
      product_id: price?.product ?? null,
      price_id: priceId,
      plan: meta.plan,
      billing_cycle: meta.cycle,
      status: "active",
      price_cents: li?.amount_total ?? price?.unit_amount ?? 0,
      payment_provider: "stripe",
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString(),
      cancel_at_period_end: true, // não renova automaticamente
      environment: env,
      updated_at: now.toISOString(),
    } as any,
    { onConflict: "stripe_subscription_id" },
  );

  if (tenantId) {
    try {
      await supabaseAdmin.rpc("fn_sync_tenant_plan", { _tenant_id: tenantId, _plan: meta.plan });
    } catch (err) {
      void reportError("payments.webhook.sync_plan_checkout", err, { tenantId, plan: meta.plan });
    }
  }
}

async function handleSubscriptionUpsert(subscription: any, env: StripeEnv) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const userId = subscription.metadata?.userId as string | undefined;
  const item = subscription.items?.data?.[0];
  const priceId =
    item?.price?.lookup_key || item?.price?.metadata?.lovable_external_id || item?.price?.id;
  const productId = item?.price?.product;
  const periodStart = item?.current_period_start ?? subscription.current_period_start;
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;
  const planMeta = priceId ? PLAN_BY_PRICE[priceId] : undefined;
  if (!planMeta) {
    void reportError(
      "payments.webhook.price_desconhecido",
      new Error("Price desconhecido em subscription — assinatura não sincronizada"),
      { priceId, subscriptionId: subscription.id },
    );
    return;
  }
  const tenantId = await resolveTenantId(supabaseAdmin, userId, subscription.metadata?.tenantId);

  await supabaseAdmin.from("subscriptions").upsert(
    {
      user_id: userId ?? null,
      tenant_id: tenantId,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer,
      product_id: productId,
      price_id: priceId,
      plan: planMeta?.plan ?? null,
      billing_cycle: planMeta?.cycle ?? "monthly",
      status: subscription.status,
      price_cents: item?.price?.unit_amount ?? 0,
      payment_provider: "stripe",
      current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: subscription.cancel_at_period_end || false,
      environment: env,
      updated_at: new Date().toISOString(),
    } as any,
    { onConflict: "stripe_subscription_id" },
  );

  if (
    tenantId &&
    planMeta &&
    (subscription.status === "active" || subscription.status === "trialing")
  ) {
    try {
      await supabaseAdmin.rpc("fn_sync_tenant_plan", {
        _tenant_id: tenantId,
        _plan: planMeta.plan,
      });
    } catch (err) {
      void reportError("payments.webhook.sync_plan_subscription", err, {
        tenantId,
        plan: planMeta.plan,
      });
    }
  }
}

async function handleSubscriptionDeleted(subscription: any, env: StripeEnv) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin
    .from("subscriptions")
    .update({
      status: "canceled",
      canceled_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as any)
    .eq("stripe_subscription_id", subscription.id)
    .eq("environment", env);
}

// Sentinel para diferenciar erro de assinatura (400) de erros transitórios (500).
class WebhookSignatureError extends Error {}

async function handleWebhook(req: Request, env: StripeEnv) {
  const { verifyWebhook } = await import("@/lib/stripe.server");
  let event: { id: string; type: string; data: { object: any } };
  try {
    event = await verifyWebhook(req, env);
  } catch (e: any) {
    // Assinatura inválida ou body malformado — 400, sem retry.
    throw new WebhookSignatureError(e?.message ?? "invalid signature");
  }

  // Deduplicação por event.id. Stripe reenvia em caso de timeout/5xx; sem esse
  // gate, handleCheckoutSessionCompleted recalcularia periodEnd a cada retry.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error: insertErr } = await supabaseAdmin
    .from("stripe_events")
    .insert({ event_id: event.id, type: event.type } as any);
  if (insertErr) {
    // 23505 = unique_violation → já processado, retorna 200 sem reprocessar.
    if ((insertErr as any).code === "23505") {
      console.log("stripe event already processed, skipping", {
        event_id: event.id,
        type: event.type,
      });
      return;
    }
    throw insertErr;
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await handleCheckoutSessionCompleted(event.data.object, env);
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated":
        await handleSubscriptionUpsert(event.data.object, env);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object, env);
        break;
      default:
        console.log("Unhandled event:", event.type);
    }
  } catch (handlerErr) {
    // Handler falhou — remove marca de processado para permitir retry legítimo do Stripe.
    await supabaseAdmin.from("stripe_events").delete().eq("event_id", event.id);
    throw handlerErr;
  }
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);

        const rawEnv = url.searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") {
          return Response.json({ received: true, ignored: "invalid env" });
        }
        const env: StripeEnv = rawEnv;
        try {
          await handleWebhook(request, env);
          return Response.json({ received: true });
        } catch (e: any) {
          if (e instanceof WebhookSignatureError) {
            // 400 apenas para assinatura inválida — Stripe não reenvia.
            void reportError("payments.webhook.signature", e, { env });
            return new Response("Invalid signature", { status: 400 });
          }
          // Erros transitórios (DB, rede, handler) → 500 para o Stripe reenviar
          // com backoff exponencial próprio.
          void reportError("payments.webhook.transient", e, {
            env,
            name: e?.name,
            code: e?.code,
          });
          return new Response("Transient error", { status: 500 });
        }
      },
    },
  },
});
