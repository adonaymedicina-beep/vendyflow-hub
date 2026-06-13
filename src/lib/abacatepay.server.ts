import { z } from 'zod';

const ABACATEPAY_API_URL = 'https://api.abacatepay.com/v1';

export interface AbacatePayCustomer {
  id: string;
  name: string;
  email: string;
  taxId: string; // CPF or CNPJ
  phone?: string;
}

export interface AbacatePaySubscription {
  id: string;
  status: 'pending' | 'active' | 'overdue' | 'canceled';
  pixCode?: string;
  pixQrCode?: string;
  expiresAt?: string;
}

export class AbacatePayService {
  private apiKey: string;

  constructor(apiKey: string) {
    if (!apiKey) throw new Error('ABACATEPAY_API_KEY is required');
    this.apiKey = apiKey;
  }

  private async request(path: string, options: RequestInit = {}) {
    const response = await fetch(`${ABACATEPAY_API_URL}${path}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new Error(`AbacatePay Error: ${error.message || response.statusText}`);
    }

    return response.json();
  }

  async createCustomer(data: { name: string; email: string; taxId: string; phone?: string }): Promise<AbacatePayCustomer> {
    return this.request('/customers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createSubscription(data: { customerId: string; planId: string; frequency: 'monthly' | 'yearly'; returnUrl: string }): Promise<AbacatePaySubscription> {
    return this.request('/subscriptions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async cancelSubscription(subscriptionId: string): Promise<void> {
    await this.request(`/subscriptions/${subscriptionId}/cancel`, {
      method: 'POST',
    });
  }

  async getSubscription(subscriptionId: string): Promise<AbacatePaySubscription> {
    return this.request(`/subscriptions/${subscriptionId}`);
  }

  /** Cria um Pix QR Code avulso (PDV). Doc: /v1/pixQrCode/create */
  async createPixQrCode(data: {
    amount: number; // centavos
    expiresIn?: number;
    description?: string;
    customer?: { name: string; cellphone?: string; email?: string; taxId?: string };
    externalId?: string;
  }): Promise<{
    id: string;
    amount: number;
    status: 'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELLED' | 'REFUNDED';
    brCode: string;
    brCodeBase64: string;
    expiresAt: string;
  }> {
    const res = await this.request('/pixQrCode/create', {
      method: 'POST',
      body: JSON.stringify({
        amount: data.amount,
        expiresIn: data.expiresIn ?? 3600,
        description: data.description,
        customer: data.customer,
        externalId: data.externalId,
      }),
    });
    return res.data ?? res;
  }

  async checkPixQrCode(id: string) {
    const res = await this.request(`/pixQrCode/check?id=${encodeURIComponent(id)}`);
    return res.data ?? res;
  }

  async verifyWebhookSignature(payload: string, signature: string, secret: string): Promise<boolean> {
    const crypto = await import('node:crypto');
    const hmac = crypto.createHmac('sha256', secret);
    const digest = hmac.update(payload).digest('hex');
    return digest === signature;
  }
}
