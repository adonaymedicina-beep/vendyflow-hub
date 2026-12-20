/**
 * Regressão: transferir_estoque deve validar quantidade, lojas e estoque disponível.
 * (Auditoria funcional 2026-12: antes aceitava 0, negativo, acima do estoque e mesma loja.)
 */
import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { createTenantFixture } from "./_fixture";
import { admin } from "./_client";

describe("transferir_estoque — validações", () => {
  it("bloqueia quantidade inválida, mesma loja e acima do estoque; aceita transferência válida", async () => {
    const fx = await createTenantFixture();
    const lojaDestino: string = randomUUID();
    await admin.from("lojas").insert({
      id: lojaDestino,
      tenant_id: fx.tenantId,
      nome: "Destino",
      slug: `d-${lojaDestino.slice(0, 6)}`,
    });
    await admin.from("produto_variantes").update({ estoque: 10 }).eq("id", fx.varianteId);

    const chamar = (qtd: number, destino: string = lojaDestino) =>
      fx.client.rpc("transferir_estoque" as never, {
        _tenant_id: fx.tenantId,
        _variante_id: fx.varianteId,
        _origem_loja_id: fx.lojaId,
        _destino_loja_id: destino,
        _quantidade: qtd,
        _usuario_id: fx.ownerId,
      });

    // Obs.: exige o recurso multi_loja no plano do tenant da fixture.
    expect((await chamar(0)).error).not.toBeNull();
    expect((await chamar(-3)).error).not.toBeNull();
    expect((await chamar(999)).error).not.toBeNull();
    expect((await chamar(1, fx.lojaId)).error).not.toBeNull();
    expect((await chamar(3)).error).toBeNull();
  });
});
