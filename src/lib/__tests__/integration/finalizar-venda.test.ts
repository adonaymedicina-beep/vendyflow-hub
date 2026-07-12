/**
 * Testes de integração da RPC `finalizar_venda` — banco Supabase local real.
 * Rodar via `bun run test:integration`.
 */
import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import {
  createTenantFixture,
  createCliente,
  createVendedor,
  createCupom,
  getEstoque,
} from "./_fixture";
import { admin } from "./_client";

const dinheiro = (valor: number) => ({ forma_pagamento: "dinheiro", valor, parcelas: 1 });

async function callFinalizarVenda(
  fx: Awaited<ReturnType<typeof createTenantFixture>>,
  overrides: Record<string, unknown> = {},
) {
  const payload = {
    tenant_id: fx.tenantId,
    loja_id: fx.lojaId,
    sessao_id: fx.sessaoCaixaId,
    vendedor_id: fx.ownerId,
    vendedores: [{ id: fx.ownerId, percentual: 100 }],
    desconto_tipo: "reais" as const,
    desconto_valor: 0,
    itens: [
      {
        produto_id: fx.produtoId,
        variante_id: fx.varianteId,
        quantidade: 1,
        desconto_tipo: "percent",
        desconto_valor: 0,
      },
    ],
    pagamentos: [dinheiro(5000)],
    ...overrides,
  };
  return fx.client.rpc("finalizar_venda" as never, { _payload: payload } as never);
}

// ---------- DEVE PASSAR ----------

describe("finalizar_venda — casos válidos", () => {
  it("venda simples em dinheiro", async () => {
    const fx = await createTenantFixture();
    const { data, error } = await callFinalizarVenda(fx);
    expect(error).toBeNull();
    expect((data as any).ok).toBe(true);
    expect((data as any).total).toBe(5000);
    expect(await getEstoque(fx.varianteId)).toBe(99);
  });

  it("desconto no item — percentual (10%)", async () => {
    const fx = await createTenantFixture();
    const { data, error } = await callFinalizarVenda(fx, {
      itens: [
        {
          produto_id: fx.produtoId,
          variante_id: fx.varianteId,
          quantidade: 1,
          desconto_tipo: "percent",
          desconto_valor: 10,
        },
      ],
      pagamentos: [dinheiro(4500)],
    });
    expect(error).toBeNull();
    expect((data as any).total).toBe(4500);
  });

  it("desconto no item — reais (R$ 5,00)", async () => {
    const fx = await createTenantFixture();
    const { data, error } = await callFinalizarVenda(fx, {
      itens: [
        {
          produto_id: fx.produtoId,
          variante_id: fx.varianteId,
          quantidade: 1,
          desconto_tipo: "reais",
          desconto_valor: 5,
        },
      ],
      pagamentos: [dinheiro(4500)],
    });
    expect(error).toBeNull();
    expect((data as any).total).toBe(4500);
  });

  it("desconto na venda inteira — reais (R$ 10,00)", async () => {
    const fx = await createTenantFixture();
    const { data, error } = await callFinalizarVenda(fx, {
      desconto_tipo: "reais",
      desconto_valor: 10,
      pagamentos: [dinheiro(4000)],
    });
    expect(error).toBeNull();
    expect((data as any).total).toBe(4000);
  });

  it("cupom válido (percentual 10%)", async () => {
    const fx = await createTenantFixture();
    const cupomId = await createCupom(fx.tenantId, {
      discountType: "percentage",
      discountValue: 10,
    });
    const { data, error } = await callFinalizarVenda(fx, {
      cupom_id: cupomId,
      pagamentos: [dinheiro(4500)],
    });
    expect(error).toBeNull();
    expect((data as any).total).toBe(4500);
    expect((data as any).desconto_cupom).toBe(500);
    // usage_count incrementou
    const { data: c } = await admin.from("cupons").select("usage_count").eq("id", cupomId).single();
    expect(c!.usage_count).toBe(1);
  });

  it("dois vendedores somando 100%", async () => {
    const fx = await createTenantFixture();
    const v2 = await createVendedor(fx.tenantId);
    const { data, error } = await callFinalizarVenda(fx, {
      vendedores: [
        { id: fx.ownerId, percentual: 60 },
        { id: v2, percentual: 40 },
      ],
    });
    expect(error).toBeNull();
    expect((data as any).vendedores_count).toBe(2);
    // Duas comissões devem ter sido criadas.
    const { data: coms } = await admin
      .from("comissoes")
      .select("id")
      .eq("venda_id", (data as any).venda_id);
    expect(coms!.length).toBe(2);
  });

  it("venda no crediário dentro do limite", async () => {
    const fx = await createTenantFixture();
    const cliente = await createCliente(fx.tenantId, { limiteCreditoCentavos: 10_000 });
    const { data, error } = await fx.client.rpc(
      "finalizar_venda" as never,
      {
        _payload: {
          tenant_id: fx.tenantId,
          loja_id: fx.lojaId,
          sessao_id: null, // crediário puro não exige caixa
          cliente_id: cliente,
          vendedor_id: fx.ownerId,
          vendedores: [{ id: fx.ownerId, percentual: 100 }],
          desconto_tipo: "reais",
          desconto_valor: 0,
          itens: [
            {
              produto_id: fx.produtoId,
              variante_id: fx.varianteId,
              quantidade: 1,
              desconto_tipo: "percent",
              desconto_valor: 0,
            },
          ],
          pagamentos: [{ forma_pagamento: "crediario", valor: 5000, parcelas: 2 }],
        },
      } as never,
    );
    expect(error).toBeNull();
    expect((data as any).total).toBe(5000);
    const { data: parcelas } = await admin
      .from("crediario_parcelas")
      .select("valor,numero_parcela")
      .eq("venda_id", (data as any).venda_id);
    expect(parcelas!.length).toBe(2);
  });

  it("troco — valor_recebido maior que valor do pagamento", async () => {
    const fx = await createTenantFixture();
    const { data, error } = await callFinalizarVenda(fx, {
      pagamentos: [
        { forma_pagamento: "dinheiro", valor: 5000, parcelas: 1, valor_recebido: 10000 },
      ],
    });
    expect(error).toBeNull();
    expect((data as any).troco).toBe(5000);
  });

  it("idempotência — mesma idempotency_key duas vezes retorna a MESMA venda", async () => {
    const fx = await createTenantFixture();
    const key = randomUUID();
    const first = await callFinalizarVenda(fx, { idempotency_key: key });
    expect(first.error).toBeNull();
    const vendaId = (first.data as any).venda_id;

    const second = await callFinalizarVenda(fx, { idempotency_key: key });
    expect(second.error).toBeNull();
    expect((second.data as any).venda_id).toBe(vendaId);
    expect((second.data as any).idempotent_replay).toBe(true);

    // Não duplicou nada:
    const { data: itens } = await admin.from("itens_venda").select("id").eq("venda_id", vendaId);
    expect(itens!.length).toBe(1);
    const { data: pags } = await admin
      .from("pagamentos_venda")
      .select("id")
      .eq("venda_id", vendaId);
    expect(pags!.length).toBe(1);
    // Estoque só caiu 1 (não 2).
    expect(await getEstoque(fx.varianteId)).toBe(99);
  });
});

// ---------- DEVE FALHAR ----------

describe("finalizar_venda — casos que devem falhar", () => {
  it("estoque insuficiente", async () => {
    const fx = await createTenantFixture({ estoqueInicial: 0 });
    const { error } = await callFinalizarVenda(fx);
    expect(error?.message ?? "").toMatch(/Estoque insuficiente/i);
  });

  it("produto inativo", async () => {
    const fx = await createTenantFixture({ produtoAtivo: false });
    const { error } = await callFinalizarVenda(fx);
    expect(error?.message ?? "").toMatch(/Produto inativo/i);
  });

  it("preco_unitario no payload é ignorado — total bate com preco_venda do banco", async () => {
    const fx = await createTenantFixture(); // preço 5000
    // Tenta forjar preço 1 centavo.
    const { data, error } = await fx.client.rpc(
      "finalizar_venda" as never,
      {
        _payload: {
          tenant_id: fx.tenantId,
          loja_id: fx.lojaId,
          sessao_id: fx.sessaoCaixaId,
          vendedor_id: fx.ownerId,
          vendedores: [{ id: fx.ownerId, percentual: 100 }],
          desconto_tipo: "reais",
          desconto_valor: 0,
          itens: [
            {
              produto_id: fx.produtoId,
              variante_id: fx.varianteId,
              quantidade: 1,
              preco_unitario: 1, // ← tentativa de sobrescrever
              desconto_tipo: "percent",
              desconto_valor: 0,
            },
          ],
          pagamentos: [dinheiro(5000)], // paga o preço REAL
        },
      } as never,
    );
    expect(error).toBeNull();
    expect((data as any).total).toBe(5000); // não 1
  });

  it("cupom esgotado (usage_limit atingido)", async () => {
    const fx = await createTenantFixture();
    const cupom = await createCupom(fx.tenantId, { usageLimit: 1, usageCount: 1 });
    const { error } = await callFinalizarVenda(fx, { cupom_id: cupom });
    expect(error?.message ?? "").toMatch(/Cupom inválido, expirado ou esgotado/i);
  });

  it("cupom expirado (validity_date < hoje)", async () => {
    const fx = await createTenantFixture();
    const cupom = await createCupom(fx.tenantId, { validityDate: "2000-01-01" });
    const { error } = await callFinalizarVenda(fx, { cupom_id: cupom });
    expect(error?.message ?? "").toMatch(/Cupom inválido, expirado ou esgotado/i);
  });

  it("cupom abaixo da compra mínima", async () => {
    const fx = await createTenantFixture();
    // Compra R$ 50, min_purchase R$ 100.
    const cupom = await createCupom(fx.tenantId, { minPurchase: 100 });
    const { error } = await callFinalizarVenda(fx, { cupom_id: cupom });
    expect(error?.message ?? "").toMatch(/Compra mínima/i);
  });

  it("soma dos percentuais dos vendedores ≠ 100", async () => {
    const fx = await createTenantFixture();
    const v2 = await createVendedor(fx.tenantId);
    const { error } = await callFinalizarVenda(fx, {
      vendedores: [
        { id: fx.ownerId, percentual: 50 },
        { id: v2, percentual: 30 },
      ],
    });
    expect(error?.message ?? "").toMatch(/Soma dos percentuais/i);
  });

  it("vendedor de outro tenant", async () => {
    const fx = await createTenantFixture();
    const outro = await createTenantFixture();
    const { error } = await callFinalizarVenda(fx, {
      vendedores: [{ id: outro.ownerId, percentual: 100 }],
    });
    expect(error?.message ?? "").toMatch(/não pertence a este tenant/i);
  });

  it("crediário acima do limite de crédito", async () => {
    const fx = await createTenantFixture();
    const cliente = await createCliente(fx.tenantId, { limiteCreditoCentavos: 1000 }); // R$ 10
    const { error } = await fx.client.rpc(
      "finalizar_venda" as never,
      {
        _payload: {
          tenant_id: fx.tenantId,
          loja_id: fx.lojaId,
          sessao_id: null,
          cliente_id: cliente,
          vendedor_id: fx.ownerId,
          vendedores: [{ id: fx.ownerId, percentual: 100 }],
          desconto_tipo: "reais",
          desconto_valor: 0,
          itens: [
            {
              produto_id: fx.produtoId,
              variante_id: fx.varianteId,
              quantidade: 1,
              desconto_tipo: "percent",
              desconto_valor: 0,
            },
          ],
          pagamentos: [{ forma_pagamento: "crediario", valor: 5000, parcelas: 1 }],
        },
      } as never,
    );
    expect(error?.message ?? "").toMatch(/Limite de crédito excedido/i);
  });

  it("pagamentos que não fecham com o total", async () => {
    const fx = await createTenantFixture();
    const { error } = await callFinalizarVenda(fx, {
      pagamentos: [dinheiro(3000)], // total é 5000
    });
    expect(error?.message ?? "").toMatch(/Pagamentos não fecham/i);
  });
});
