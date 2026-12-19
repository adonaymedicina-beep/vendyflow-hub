/**
 * Regressão: finalizar_venda deve bloquear desconto manual acima do teto
 * configurado em role_discount_limits para o cargo do chamador.
 */
import { describe, it, expect } from "vitest";
import { createTenantFixture } from "./_fixture";
import { admin } from "./_client";

const dinheiro = (valor: number) => ({
  forma_pagamento: "dinheiro",
  valor,
  parcelas: 1,
});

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
  return fx.client.rpc(
    "finalizar_venda" as never,
    {
      _payload: payload,
    } as never,
  );
}

describe("finalizar_venda — teto de desconto por cargo", () => {
  it("bloqueia desconto manual acima do teto do cargo do operador", async () => {
    const fx = await createTenantFixture();
    // teto de 10% para o cargo do owner
    await admin.from("role_discount_limits").insert({
      tenant_id: fx.tenantId,
      role: "owner",
      desconto_max_percentual: 10,
    });
    const { data, error } = await callFinalizarVenda(fx, {
      desconto_tipo: "percent",
      desconto_valor: 20,
      pagamentos: [dinheiro(4000)],
    });
    expect(data).toBeNull();
    expect(error).not.toBeNull();
    expect(error!.message).toMatch(/limite do cargo/i);
  });

  it("permite desconto manual dentro do teto do cargo", async () => {
    const fx = await createTenantFixture();
    await admin.from("role_discount_limits").insert({
      tenant_id: fx.tenantId,
      role: "owner",
      desconto_max_percentual: 15,
    });
    const { data, error } = await callFinalizarVenda(fx, {
      desconto_tipo: "percent",
      desconto_valor: 10,
      pagamentos: [dinheiro(4500)],
    });
    expect(error).toBeNull();
    expect((data as any).ok).toBe(true);
    expect((data as any).total).toBe(4500);
  });

  it("sem configuração de teto para o cargo, não bloqueia", async () => {
    const fx = await createTenantFixture();
    // nenhuma linha em role_discount_limits
    const { data, error } = await callFinalizarVenda(fx, {
      desconto_tipo: "percent",
      desconto_valor: 50,
      pagamentos: [dinheiro(2500)],
    });
    expect(error).toBeNull();
    expect((data as any).ok).toBe(true);
  });
});
