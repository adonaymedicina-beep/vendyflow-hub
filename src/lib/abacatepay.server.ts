const ABACATEPAY_API_URL = 'https://api.abacatepay.com/v1';

export interface PixQrCode {
  id: string;
  amount: number;
  status: 'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELLED' | 'REFUNDED';
  brCode: string;
  brCodeBase64: string;
  expiresAt: string;
  devMode?: boolean;
}

export interface Billing {
  id: string;
  url: string;
  status: string;
  devMode?: boolean;
}

export interface AbacatePayCustomer {
  name: string;
  email: string;
  taxId: string;
  cellphone?: string;
}

export class AbacatePayService {
  constructor(private apiKey: string) {
    if (!apiKey) throw new Error('ABACATEPAY_API_KEY is required');
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(`${ABACATEPAY_API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      throw new Error(`AbacatePay: ${json.error || json.message || res.statusText}`);
    }
    return json.data as T;
  }

  /** Cria um PIX QR Code (copia e cola + imagem) — usado embutido no nosso checkout */
  createPixQrCode(input: {
    amount: number; // em centavos
    expiresIn?: number; // segundos (default 1800 = 30min)
    description?: string;
    customer: AbacatePayCustomer;
  }): Promise<PixQrCode> {
    return this.request<PixQrCode>('/pixQrCode/create', {
      method: 'POST',
      body: JSON.stringify({
        amount: input.amount,
        expiresIn: input.expiresIn ?? 1800,
        description: input.description ?? 'Assinatura Vendy360',
        customer: input.customer,
      }),
    });
  }

  /** Verifica status de um PIX QR Code (para polling) */
  checkPixQrCode(id: string): Promise<{ status: PixQrCode['status']; expiresAt: string }> {
    return this.request(`/pixQrCode/check?id=${encodeURIComponent(id)}`, { method: 'GET' });
  }

  /** Cria um billing hospedado (página do AbacatePay) — usado para cartão */
  createBilling(input: {
    amount: number; // em centavos
    description: string;
    methods?: Array<'PIX' | 'CREDIT_CARD'>;
    returnUrl: string;
    completionUrl: string;
    customer: AbacatePayCustomer;
    externalId?: string;
  }): Promise<Billing> {
    return this.request<Billing>('/billing/create', {
      method: 'POST',
      body: JSON.stringify({
        frequency: 'ONE_TIME',
        methods: input.methods ?? ['CREDIT_CARD'],
        products: [
          {
            externalId: input.externalId ?? 'plan',
            name: input.description,
            quantity: 1,
            price: input.amount,
          },
        ],
        returnUrl: input.returnUrl,
        completionUrl: input.completionUrl,
        customer: input.customer,
      }),
    });
  }

  async verifyWebhookSignature(payload: string, signature: string, secret: string): Promise<boolean> {
    const crypto = await import('node:crypto');
    const digest = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
    } catch {
      return false;
    }
  }
}
