/**
 * Smoke test — Vitest bootstrap para o Bloco 7.
 * Testes de integração contra o banco (finalizar_venda, RPC de estoque)
 * ficam como follow-up: exigem `supabase start` local + fixture de tenant.
 */
import { describe, it, expect } from "vitest";

describe("smoke", () => {
  it("vitest runs", () => {
    expect(1 + 1).toBe(2);
  });

  it("centavos math sanity — R$ 10,00 → 1000 centavos", () => {
    const reais = 10;
    const centavos = Math.round(reais * 100);
    expect(centavos).toBe(1000);
  });
});
