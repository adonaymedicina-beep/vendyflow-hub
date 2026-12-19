/**
 * Regressão: fechar_caixa deve contar APENAS dinheiro físico no esperado da
 * gaveta. Vendas eletrônicas (pix/débito/crédito) NÃO entram no esperado.
 *
 * Cenário: abre com R$ 100, venda R$ 500 em dinheiro + R$ 300 em cartão,
 * sangria R$ 20, operador conta R$ 580 → esperado = 100 + 500 - 20 = 580;
 * diferença = 0. O cartão (300) NÃO conta.
 */
import { describe, it, expect } from "vitest";
import { createTenantFixture } from "./_fixture";
import { admin } from "./_client";

describe("fechar_caixa — dinheiro físico vs eletrônico", () => {
  it("cartão não entra no saldo esperado; venda em dinheiro entra", async () => {
    const fx = await createTenantFixture({ precoVendaCentavos: 50000 }); // R$500

    // abre com R$100
    await admin.from("caixa_sessoes").update({ saldo_inicial: 10000 }).eq("id", fx.sessaoCaixaId);

    // venda em DINHEIRO — R$500
    const vendaDinheiro = await fx.client.rpc(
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
          pagamentos: [{ forma_pagamento: "dinheiro", valor: 50000, parcelas: 1 }],
        },
      } as never,
    );
    expect(vendaDinheiro.error).toBeNull();

    // venda no CARTÃO (débito) — R$300 (usa outro produto virtualmente com preço 300)
    // Reaproveita o mesmo produto: cria segunda venda com preço via novo produto.
    const produto2 = crypto.randomUUID();
    const variante2 = crypto.randomUUID();
    await admin.from("produtos").insert({
      id: produto2,
      tenant_id: fx.tenantId,
      nome: "Produto 2",
      preco_venda: 30000,
      ativo: true,
      unidade_medida: "un",
    });
    await admin.from("produto_variantes").insert({
      id: variante2,
      tenant_id: fx.tenantId,
      produto_id: produto2,
      nome: "Único",
      estoque: 100,
      ativo: true,
    });

    const vendaCartao = await fx.client.rpc(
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
              produto_id: produto2,
              variante_id: variante2,
              quantidade: 1,
              desconto_tipo: "percent",
              desconto_valor: 0,
            },
          ],
          pagamentos: [{ forma_pagamento: "debito", valor: 30000, parcelas: 1 }],
        },
      } as never,
    );
    expect(vendaCartao.error).toBeNull();

    // sangria de R$20
    await admin.from("caixa_movimentacoes").insert({
      tenant_id: fx.tenantId,
      loja_id: fx.lojaId,
      sessao_id: fx.sessaoCaixaId,
      tipo: "sangria",
      valor: 2000,
      descricao: "sangria teste",
    });

    // Confere que os tipos gravados são discriminados:
    const { data: movs } = await admin
      .from("caixa_movimentacoes")
      .select("tipo,valor")
      .eq("sessao_id", fx.sessaoCaixaId);
    const tipos = (movs || []).map((m: any) => m.tipo).sort();
    expect(tipos).toContain("venda_dinheiro");
    expect(tipos).toContain("venda_eletronica");
    expect(tipos).not.toContain("venda"); // não deve mais gravar genérico

    // Esperado = 10000 + 50000 (dinheiro) - 2000 (sangria) = 58000. Cartão fora.
    // Operador conta R$580,00 → diferença 0.
    const { data, error } = await fx.client.rpc("fechar_caixa" as never, {
      _sessao_id: fx.sessaoCaixaId,
      _valor_declarado: 58000,
    });
    expect(error).toBeNull();
    expect((data as { saldo_esperado: number }).saldo_esperado).toBe(58000);
    expect((data as { diferenca: number }).diferenca).toBe(0);

    const { data: sessao } = await admin
      .from("caixa_sessoes")
      .select("status, saldo_final, saldo_declarado, diferenca")
      .eq("id", fx.sessaoCaixaId)
      .single();
    expect(sessao!.status).toBe("fechado");
    expect(sessao!.saldo_final).toBe(58000);
    expect(sessao!.saldo_declarado).toBe(58000);
    expect(sessao!.diferenca).toBe(0);
  });
});
