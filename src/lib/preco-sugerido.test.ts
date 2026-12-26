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

  it("meta baixa demais: usa a meta mínima viável e avisa", () => {
    // caso real: fixos 7.050, meta 11.173,23, 9,5% por venda, 27% de lucro
    const r = calcularPrecoSugerido({
      custo: 60,
      fixos: 7050,
      meta: 11173.23,
      variaveisPct: 9.5,
      lucroPct: 27,
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.metaAjustada).toBe(true);
      expect(r.metaUsada).toBeCloseTo(7050 / (1 - 0.095 - 0.27 - 0.35), 0);
      expect(r.precoExato).toBeCloseTo(60 / 0.35, 1);
      expect(r.preco).toBe(179.9);
    }
  });
  it("meta boa não é alterada", () => {
    const r = calcularPrecoSugerido({
      custo: 60,
      fixos: 7050,
      meta: 38108,
      variaveisPct: 9.5,
      lucroPct: 27,
    });
    expect(r.ok && r.metaAjustada).toBe(false);
  });
  it("bloqueia só quando por venda + lucro não deixam folga", () => {
    expect(
      calcularPrecoSugerido({
        custo: 10,
        fixos: 9000,
        meta: 10000,
        variaveisPct: 40,
        lucroPct: 25,
      }),
    ).toEqual({ ok: false, motivo: "percentuais_altos" });
  });
});
