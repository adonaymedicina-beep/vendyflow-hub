/**
 * Regressão: ajustar_estoque_conferencia deve aplicar DELTA por variante,
 * com FOR UPDATE, e registrar movimentacoes_estoque com variante_id real
 * (nunca null nem valor absoluto).
 */
import { describe, it, expect } from "vitest";
import { createTenantFixture, getEstoque } from "./_fixture";
import { admin } from "./_client";

describe("ajustar_estoque_conferencia — delta por variante", () => {
  it("aplica delta (conferido - saldo_atual) e registra a variante correta", async () => {
    const fx = await createTenantFixture({ estoqueInicial: 10 });

    const { data, error } = await fx.client.rpc("ajustar_estoque_conferencia", {
      _variante_id: fx.varianteId,
      _conferido: 7,
      _motivo: "Conferência teste",
    });
    expect(error).toBeNull();
    expect((data as any).delta).toBe(-3);
    expect((data as any).saldo_anterior).toBe(10);
    expect((data as any).saldo_novo).toBe(7);

    expect(await getEstoque(fx.varianteId)).toBe(7);

    const { data: movs } = await admin
      .from("movimentacoes_estoque")
      .select("variante_id, tipo, quantidade")
      .eq("tenant_id", fx.tenantId)
      .eq("variante_id", fx.varianteId);
    expect(movs).toHaveLength(1);
    expect(movs![0].variante_id).toBe(fx.varianteId);
    expect(movs![0].tipo).toBe("ajuste");
    expect(movs![0].quantidade).toBe(-3);
  });

  it("delta positivo quando conferido > saldo", async () => {
    const fx = await createTenantFixture({ estoqueInicial: 4 });
    const { data, error } = await fx.client.rpc("ajustar_estoque_conferencia", {
      _variante_id: fx.varianteId,
      _conferido: 10,
    });
    expect(error).toBeNull();
    expect((data as any).delta).toBe(6);
    expect(await getEstoque(fx.varianteId)).toBe(10);
  });

  it("recusa variante de outro tenant", async () => {
    const a = await createTenantFixture({ estoqueInicial: 5 });
    const b = await createTenantFixture({ estoqueInicial: 5 });
    const { error } = await a.client.rpc("ajustar_estoque_conferencia", {
      _variante_id: b.varianteId,
      _conferido: 1,
    });
    expect(error).not.toBeNull();
    // saldo da variante alheia intacto
    expect(await getEstoque(b.varianteId)).toBe(5);
  });
});
