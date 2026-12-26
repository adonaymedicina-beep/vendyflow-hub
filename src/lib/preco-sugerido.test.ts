import { describe, expect, it } from "vitest";
import { arredondarVitrine, calcularPrecoSugerido } from "./preco-sugerido";

describe("preço sugerido", () => {
  it("calcula o exemplo combinado (fixos 9.500 / meta 40.000, 10% por venda, 15% lucro)", () => {
    const r = calcularPrecoSugerido({
      custo: 80,
      fixos: 9500,
      meta: 40000,
      variaveisPct: 10,
      lucroPct: 15,
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.fixosPct).toBeCloseTo(23.75, 2);
      expect(r.precoExato).toBeCloseTo(156.1, 1);
      expect(r.preco).toBe(159.9);
    }
  });
  it("arredonda para 9,90", () => {
    expect(arredondarVitrine(154)).toBe(159.9);
    expect(arredondarVitrine(159.9)).toBe(159.9);
    expect(arredondarVitrine(160)).toBe(169.9);
    expect(arredondarVitrine(5)).toBe(9.9);
  });
  it("não sugere sem custo, meta ou fixos", () => {
    expect(
      calcularPrecoSugerido({ custo: 0, fixos: 1, meta: 1, variaveisPct: 0, lucroPct: 0 }),
    ).toEqual({ ok: false, motivo: "sem_custo" });
    expect(
      calcularPrecoSugerido({ custo: 10, fixos: 1, meta: 0, variaveisPct: 0, lucroPct: 0 }),
    ).toEqual({ ok: false, motivo: "sem_meta" });
    expect(
      calcularPrecoSugerido({ custo: 10, fixos: 0, meta: 1000, variaveisPct: 0, lucroPct: 0 }),
    ).toEqual({ ok: false, motivo: "sem_fixos" });
  });
  it("bloqueia quando os percentuais somam demais", () => {
    expect(
      calcularPrecoSugerido({ custo: 10, fixos: 9000, meta: 10000, variaveisPct: 5, lucroPct: 20 }),
    ).toEqual({ ok: false, motivo: "percentuais_altos" });
  });
});
