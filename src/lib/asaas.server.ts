/**
 * VENDY360-DOC — Asaas (server)
 * Arquivo: src/lib/asaas.server.ts
 *
 * Integração server-side com Asaas (gateway de pagamentos brasileira).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

const ASAAS_API_URL = "https://api.asaas.com/v3";

interface AsaasCustomer {
  id: string;
  name: string;
  cpfCnpj: string;
}

interface AsaasCharge {
  id: string;
  invoiceUrl: string;
  bankSlipUrl: string;
  pixQrCode?: string;
  nossoNumero: string;
}

export class AsaasService {
  private apiKey: string;

  constructor(apiKey: string) {
    if (!apiKey) throw new Error("ASAAS_API_KEY is required");
    this.apiKey = apiKey;
  }

  private async request(path: string, options: RequestInit = {}) {
    const response = await fetch(`${ASAAS_API_URL}${path}`, {
      ...options,
      headers: {
        access_token: this.apiKey,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: "Unknown error" }));
      throw new Error(`Asaas Error: ${error.errors?.[0]?.description || response.statusText}`);
    }

    return response.json();
  }

  async createCustomer(data: {
    name: string;
    cpfCnpj: string;
    email?: string;
    mobilePhone?: string;
  }): Promise<AsaasCustomer> {
    return this.request("/customers", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async createCharge(data: {
    customer: string;
    billingType: "BOLETO" | "PIX" | "UNDEFINED";
    value: number;
    dueDate: string;
    description: string;
  }): Promise<AsaasCharge> {
    return this.request("/payments", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getCharge(chargeId: string): Promise<AsaasCharge> {
    return this.request(`/payments/${chargeId}`);
  }

  async deleteCharge(chargeId: string): Promise<void> {
    await this.request(`/payments/${chargeId}`, {
      method: "DELETE",
    });
  }
}
