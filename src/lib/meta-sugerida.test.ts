import { describe, expect, it } from "vitest";
import { calcularMeta } from "./meta-sugerida";

describe("meta sugerida", () => {
  it("caso da loja: fixos 7.050, 9,5% por venda, margem 61,5%, lucro 30%", () => {
    const r = calcularMeta({
      fixos: 7050,
      variaveisPct: 9.5,
      lucroPct: 30,
      margemProdutos: 0.615,
      diasNoMes: 31,
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.equilibrio).toBeCloseTo(7050 / 0.52, 0);
      expect(r.meta).toBeCloseTo(7050 / 0.22, 0);
      expect(r.lucro).toBeCloseTo((7050 / 0.22) * 0.3, 0);
      expect(r.meta).toBeGreaterThan(r.equilibrio);
    }
  });
  it("lucro zero dá o ponto de equilíbrio", () => {
    const r = calcularMeta({
      fixos: 5000,
      variaveisPct: 10,
      lucroPct: 0,
      margemProdutos: 0.5,
      diasNoMes: 30,
    });
    expect(r.ok && Math.abs(r.meta - r.equilibrio) < 0.01).toBe(true);
  });
  it("sem margem de produtos, sem fixos e impossível", () => {
    expect(
      calcularMeta({ fixos: 1, variaveisPct: 0, lucroPct: 0, margemProdutos: null, diasNoMes: 30 }),
    ).toEqual({ ok: false, motivo: "sem_margem" });
    expect(
      calcularMeta({ fixos: 0, variaveisPct: 0, lucroPct: 0, margemProdutos: 0.5, diasNoMes: 30 }),
    ).toEqual({ ok: false, motivo: "sem_fixos" });
    const r = calcularMeta({
      fixos: 5000,
      variaveisPct: 10,
      lucroPct: 45,
      margemProdutos: 0.5,
      diasNoMes: 30,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.motivo).toBe("impossivel");
      expect(r.equilibrio).toBeCloseTo(12500, 0);
    }
  });
});
