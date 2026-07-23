/**
 * Regressão: custo_unitario snapshotado em itens_venda preserva CMV histórico.
 *
 * Bug: DRE calculava CMV a partir de produtos.preco_custo atual — alterar o
 * custo mudava retroativamente o lucro de meses passados.
 *
 * Cenário: inserimos um item de venda com produto de custo=1000; depois
 * alteramos preco_custo para 9999. O custo_unitario no item permanece 1000.
 */
import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { createTenantFixture } from "./_fixture";
import { admin } from "./_client";

describe("itens_venda.custo_unitario — snapshot preserva DRE histórica", () => {
  it("não muda quando o preco_custo do produto é alterado depois", async () => {
    const fx = await createTenantFixture();

    // Define o custo vigente do produto = 1000 (centavos).
    await admin.from("produtos").update({ preco_custo: 1000 }).eq("id", fx.produtoId);

    // Cria uma venda mínima.
    const vendaId = randomUUID();
    const { error: vErr } = await admin.from("vendas").insert({
      id: vendaId,
      tenant_id: fx.tenantId,
      loja_id: fx.lojaId,
      usuario_id: fx.ownerId,
      status: "finalizada",
      total: 5000,
      subtotal: 5000,
    });
    if (vErr) throw vErr;

    // Insere um item — o trigger deve copiar preco_custo=1000 para custo_unitario.
    const itemId = randomUUID();
    const { error: iErr } = await admin.from("itens_venda").insert({
      id: itemId,
      tenant_id: fx.tenantId,
      venda_id: vendaId,
      produto_id: fx.produtoId,
      variante_id: fx.varianteId,
      quantidade: 1,
      preco_unitario: 5000,
      subtotal: 5000,
    });
    if (iErr) throw iErr;

    const { data: snap } = await admin
      .from("itens_venda")
      .select("custo_unitario")
      .eq("id", itemId)
      .single();
    expect(snap?.custo_unitario).toBe(1000);

    // Alterar o custo do produto NÃO deve mexer no item já persistido.
    await admin.from("produtos").update({ preco_custo: 9999 }).eq("id", fx.produtoId);

    const { data: after } = await admin
      .from("itens_venda")
      .select("custo_unitario")
      .eq("id", itemId)
      .single();
    expect(after?.custo_unitario).toBe(1000);
  });
});
