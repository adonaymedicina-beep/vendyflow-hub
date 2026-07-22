/**
 * Regressão: finalizar_inventario deve aplicar DELTA (não valor absoluto).
 *
 * Bug: UPDATE produto_variantes SET estoque = quantidade_final apagava
 * vendas ocorridas entre o snapshot (saldo_sistema) e o finalize.
 *
 * Cenário: snapshot=10, venda de 2 durante contagem (real=8), operador conta 9.
 * Esperado: estoque final = 8 + (9-10) = 7.
 */
import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { createTenantFixture, getEstoque } from "./_fixture";
import { admin } from "./_client";

describe("finalizar_inventario — aplica delta, não valor absoluto", () => {
  it("preserva vendas ocorridas entre snapshot e finalize", async () => {
    const fx = await createTenantFixture({ estoqueInicial: 10 });

    // 1) Cria contagem com snapshot saldo_sistema=10.
    const contagemId = randomUUID();
    const { error: cErr } = await admin.from("inventario_contagens").insert({
      id: contagemId,
      tenant_id: fx.tenantId,
      loja_id: fx.lojaId,
      status: "em_andamento",
      iniciado_por: fx.ownerId,
    });
    if (cErr) throw cErr;

    const { error: iErr } = await admin.from("inventario_contagem_itens").insert({
      contagem_id: contagemId,
      tenant_id: fx.tenantId,
      variante_id: fx.varianteId,
      produto_id: fx.produtoId,
      saldo_sistema: 10,
      quantidade_final: 9, // operador contou 9
    });
    if (iErr) throw iErr;

    // 2) Simula venda de 2 unidades durante a contagem: estoque cai para 8.
    await admin
      .from("produto_variantes")
      .update({ estoque: 8 })
      .eq("id", fx.varianteId);

    // 3) Finaliza.
    const { error: fErr } = await admin.rpc("finalizar_inventario", {
      _contagem_id: contagemId,
    });
    expect(fErr).toBeNull();

    // 4) Estoque final deve ser 8 + (9-10) = 7, NÃO 9.
    const estoque = await getEstoque(fx.varianteId);
    expect(estoque).toBe(7);
  });
});
