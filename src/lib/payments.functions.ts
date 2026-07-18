/**
 * VENDY360-DOC — Pagamentos (RPC)
 * Arquivo: src/lib/payments.functions.ts
 *
 * Server functions para iniciar checkout e gerenciar assinaturas.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { createServerFn } from "@tanstack/react-start";

type StripeEnv = "sandbox" | "live";
type StripeClient = ReturnType<typeof import("./stripe.server").createStripeClient>;

type CheckoutSessionResult = { clientSecret: string } | { error: string };

async function resolveOrCreateCustomer(
  stripe: StripeClient,
  options: { email?: string; userId?: string },
): Promise<string> {
  if (options.userId && !/^[a-zA-Z0-9_-]+$/.test(options.userId)) {
    throw new Error("Invalid userId");
  }
  if (options.userId) {
    const found = await stripe.customers.search({
      query: `metadata['userId']:'${options.userId}'`,
      limit: 1,
    });
    if (found.data.length) return found.data[0].id;
  }
  if (options.email) {
    const existing = await stripe.customers.list({ email: options.email, limit: 1 });
    if (existing.data.length) {
      const customer = existing.data[0];
      if (options.userId && customer.metadata?.userId !== options.userId) {
        await stripe.customers.update(customer.id, {
          metadata: { ...customer.metadata, userId: options.userId },
        });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(options.email && { email: options.email }),
    ...(options.userId && { metadata: { userId: options.userId } }),
  });
  return created.id;
}

export const createCheckoutSession = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      priceId: string;
      customerEmail?: string;
      userId?: string;
      tenantId?: string;
      returnUrl: string;
      environment: StripeEnv;
    }) => {
      if (!/^[a-zA-Z0-9_-]+$/.test(data.priceId)) throw new Error("Invalid priceId");
      if (data.tenantId && !/^[a-zA-Z0-9_-]+$/.test(data.tenantId)) {
        throw new Error("Invalid tenantId");
      }
      return data;
    },
  )
  .handler(async ({ data }): Promise<CheckoutSessionResult> => {
    try {
      const { createStripeClient } = await import("./stripe.server");
      const stripe = createStripeClient(data.environment);

      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      if (!prices.data.length) throw new Error("Preço não encontrado");
      const stripePrice = prices.data[0];
      const isRecurring = stripePrice.type === "recurring";
      let productDescription: string | undefined;
      if (!isRecurring) {
        const productId =
          typeof stripePrice.product === "string" ? stripePrice.product : stripePrice.product.id;
        const product = await stripe.products.retrieve(productId);
        productDescription = product.name;
      }

      const customerId =
        data.customerEmail || data.userId
          ? await resolveOrCreateCustomer(stripe, {
              email: data.customerEmail,
              userId: data.userId,
            })
          : undefined;

      const session = await stripe.checkout.sessions.create({
        line_items: [{ price: stripePrice.id, quantity: 1 }],
        mode: isRecurring ? "subscription" : "payment",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        // Assinatura aceita APENAS cartão e boleto — PIX foi removido do fluxo
        // de assinatura por decisão de negócio. Não readicione "pix" aqui sem
        // alinhamento. Boleto só é aceito em pagamentos avulsos (mode=payment);
        // assinaturas recorrentes seguem apenas com cartão (limitação Stripe).
        payment_method_types: isRecurring ? ["card"] : ["card", "boleto"],
        ...(!isRecurring && { payment_intent_data: { description: productDescription } }),
        ...(customerId && { customer: customerId }),
        ...(data.userId && {
          metadata: {
            userId: data.userId,
            priceId: data.priceId,
            ...(data.tenantId && { tenantId: data.tenantId }),
          },
          ...(isRecurring && {
            subscription_data: {
              metadata: {
                userId: data.userId,
                ...(data.tenantId && { tenantId: data.tenantId }),
              },
            },
          }),
        }),
      });

      return { clientSecret: session.client_secret ?? "" };
    } catch (error) {
      const { getStripeErrorMessage } = await import("./stripe.server");
      return { error: getStripeErrorMessage(error) };
    }
  });
