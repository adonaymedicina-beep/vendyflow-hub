/**
 * Testes de `cancelar_venda_completo` — banco Supabase local real.
 */
import { describe, it, expect } from "vitest";
import { createTenantFixture, createCliente, createCupom, getEstoque } from "./_fixture";
import { admin } from "./_client";

describe("cancelar_venda_completo", () => {
  it("estorna o estoque de cada item", async () => {
    const fx = await createTenantFixture({ estoqueInicial: 10 });
    const { data } = await fx.client.rpc(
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
              quantidade: 3,
              desconto_tipo: "percent",
              desconto_valor: 0,
            },
          ],
          pagamentos: [{ forma_pagamento: "dinheiro", valor: 15000, parcelas: 1 }],
        },
      } as never,
    );
    const vendaId = (data as any).venda_id;
    expect(await getEstoque(fx.varianteId)).toBe(7);

    const cancel = await fx.client.rpc(
      "cancelar_venda_completo" as never,
      {
        p_venda_id: vendaId,
        p_tenant_id: fx.tenantId,
      } as never,
    );
    expect(cancel.error).toBeNull();
    expect(await getEstoque(fx.varianteId)).toBe(10);
  });

  it("decrementa usage_count do cupom", async () => {
    const fx = await createTenantFixture();
    const cupom = await createCupom(fx.tenantId, {
      discountType: "percentage",
      discountValue: 10,
      usageCount: 0,
    });
    const { data } = await fx.client.rpc(
      "finalizar_venda" as never,
      {
        _payload: {
          tenant_id: fx.tenantId,
          loja_id: fx.lojaId,
          sessao_id: fx.sessaoCaixaId,
          vendedor_id: fx.ownerId,
          vendedores: [{ id: fx.ownerId, percentual: 100 }],
          cupom_id: cupom,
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
          pagamentos: [{ forma_pagamento: "dinheiro", valor: 4500, parcelas: 1 }],
        },
      } as never,
    );
    const { data: cAntes } = await admin
      .from("cupons")
      .select("usage_count")
      .eq("id", cupom)
      .single();
    expect(cAntes!.usage_count).toBe(1);

    await fx.client.rpc(
      "cancelar_venda_completo" as never,
      {
        p_venda_id: (data as any).venda_id,
        p_tenant_id: fx.tenantId,
      } as never,
    );

    const { data: cDepois } = await admin
      .from("cupons")
      .select("usage_count")
      .eq("id", cupom)
      .single();
    expect(cDepois!.usage_count).toBe(0);
  });

  it("cancela parcelas do crediário", async () => {
    const fx = await createTenantFixture();
    const cliente = await createCliente(fx.tenantId, { limiteCreditoCentavos: 50000 });
    const { data } = await fx.client.rpc(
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
          pagamentos: [{ forma_pagamento: "crediario", valor: 5000, parcelas: 3 }],
        },
      } as never,
    );
    const vendaId = (data as any).venda_id;

    await fx.client.rpc(
      "cancelar_venda_completo" as never,
      {
        p_venda_id: vendaId,
        p_tenant_id: fx.tenantId,
      } as never,
    );

    const { data: parcelas } = await admin
      .from("crediario_parcelas")
      .select("status")
      .eq("venda_id", vendaId);
    expect(parcelas!.length).toBeGreaterThan(0);
    for (const p of parcelas!) {
      expect(p.status).toBe("cancelada");
    }
  });
});
