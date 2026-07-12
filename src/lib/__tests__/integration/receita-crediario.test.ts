/**
 * Regressão: dupla contagem de receita no crediário.
 *
 * finalizar_venda deve lançar em `lancamentos_financeiros` APENAS o que
 * entrou de fato (à vista). O que foi parcelado no crediário só vira
 * receita quando a parcela é baixada — senão a venda conta duas vezes
 * no DRE.
 */
import { describe, it, expect } from "vitest";
import { createTenantFixture, createCliente } from "./_fixture";
import { admin } from "./_client";

async function receitaDaVenda(vendaId: string): Promise<number> {
  const { data, error } = await admin
    .from("lancamentos_financeiros")
    .select("valor")
    .eq("venda_id", vendaId)
    .eq("tipo", "receita");
  if (error) throw error;
  return (data ?? []).reduce((s, r: { valor: number }) => s + Number(r.valor), 0);
}

describe("finalizar_venda — receita vs crediário (sem dupla contagem)", () => {
  it("R$ 300 à vista (dinheiro) → 1 receita de R$ 300 (30000 centavos)", async () => {
    const fx = await createTenantFixture({ precoVendaCentavos: 30000 });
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
              desconto_tipo: "percent",
              desconto_valor: 0,
            },
          ],
          pagamentos: [{ forma_pagamento: "dinheiro", valor: 30000, parcelas: 1 }],
        },
      } as never,
    );
    expect(error).toBeNull();
    expect(await receitaDaVenda((data as any).venda_id)).toBe(30000);
  });

  it("R$ 300 100% no crediário (3x) → nenhuma receita na venda", async () => {
    const fx = await createTenantFixture({ precoVendaCentavos: 30000 });
    const cliente = await createCliente(fx.tenantId, { limiteCreditoCentavos: 100000 });
    const { data, error } = await fx.client.rpc(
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
          pagamentos: [{ forma_pagamento: "crediario", valor: 30000, parcelas: 3 }],
        },
      } as never,
    );
    expect(error).toBeNull();
    expect(await receitaDaVenda((data as any).venda_id)).toBe(0);
  });

  it("R$ 300 = R$ 100 pix + R$ 200 crediário → receita de R$ 100 na venda", async () => {
    const fx = await createTenantFixture({ precoVendaCentavos: 30000 });
    const cliente = await createCliente(fx.tenantId, { limiteCreditoCentavos: 100000 });
    const { data, error } = await fx.client.rpc(
      "finalizar_venda" as never,
      {
        _payload: {
          tenant_id: fx.tenantId,
          loja_id: fx.lojaId,
          sessao_id: fx.sessaoCaixaId,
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
          pagamentos: [
            { forma_pagamento: "pix", valor: 10000, parcelas: 1 },
            { forma_pagamento: "crediario", valor: 20000, parcelas: 2 },
          ],
        },
      } as never,
    );
    expect(error).toBeNull();
    expect(await receitaDaVenda((data as any).venda_id)).toBe(10000);
  });
});
