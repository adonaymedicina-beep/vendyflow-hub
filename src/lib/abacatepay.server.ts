// Abacatepay wrapper (server-only). PIX recorrente — gateway principal BR.
// https://abacatepay.com/docs
// Env lida dentro das funções (process.env só existe em runtime no servidor).

import { createHmac, timingSafeEqual } from "crypto";

const BASE = "https://api.abacatepay.com/v1";

function apiKey(): string {
  const key = process.env.ABACATEPAY_API_KEY;
  if (!key) throw new Error("ABACATEPAY_API_KEY não configurada");
  return key;
}

async function abacateFetch<T = unknown>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
      ...(init?.headers || {}),
    },
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg = (json?.message as string) || `Abacatepay ${res.status}`;
    throw new Error(msg);
  }
  return json as T;
}

export interface AbacateCustomer {
  id: string;
  name: string;
  email: string;
  taxId: string;
  cellphone?: string;
}

export async function createCustomer(input: {
  name: string;
  email: string;
  cpfCnpj: string;
  phone?: string;
}): Promise<AbacateCustomer> {
  const res = await abacateFetch<{ data: AbacateCustomer }>("/customer/create", {
    method: "POST",
    body: JSON.stringify({
      name: input.name,
      email: input.email,
      taxId: input.cpfCnpj.replace(/\D/g, ""),
      cellphone: input.phone?.replace(/\D/g, ""),
    }),
  });
  return res.data;
}

export interface AbacateSubscription {
  id: string;
  status: string;
  pixQrCode?: string;
  pixCode?: string;
  expiresAt?: string;
  url?: string;
}

export async function createSubscription(input: {
  customerId: string;
  externalPlanId: string;
  callbackUrl: string;
  metadata?: Record<string, string>;
}): Promise<AbacateSubscription> {
  const res = await abacateFetch<{ data: AbacateSubscription }>(
    "/billing/create",
    {
      method: "POST",
      body: JSON.stringify({
        customerId: input.customerId,
        products: [{ externalId: input.externalPlanId, quantity: 1 }],
        returnUrl: input.callbackUrl,
        completionUrl: input.callbackUrl,
        frequency: "MONTHLY",
        methods: ["PIX"],
        metadata: input.metadata,
      }),
    },
  );
  return res.data;
}

export async function cancelSubscription(subscriptionId: string) {
  return abacateFetch(`/billing/${subscriptionId}/cancel`, { method: "POST" });
}

export async function getSubscription(subscriptionId: string) {
  return abacateFetch(`/billing/${subscriptionId}`);
}

/** Verifica HMAC do webhook (timing-safe). */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string | null,
): boolean {
  const secret = process.env.ABACATEPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  try {
    return timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}
