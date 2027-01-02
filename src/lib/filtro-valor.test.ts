import { describe, expect, it } from "vitest";
import { dentroDaFaixa, faixaAtiva, faixaDeValor, textoParaCentavos } from "./filtro-valor";

describe("textoParaCentavos", () => {
  it("entende os formatos digitados", () => {
    expect(textoParaCentavos("79,90")).toBe(7990);
    expect(textoParaCentavos("79.90")).toBe(7990);
    expect(textoParaCentavos("R$ 50")).toBe(5000);
    expect(textoParaCentavos("1.234,56")).toBe(123456);
    expect(textoParaCentavos("1,234.56")).toBe(123456);
    expect(textoParaCentavos("1.234")).toBe(123400);
    expect(textoParaCentavos("0,5")).toBe(50);
  });
  it("vazio ou inválido vira null", () => {
    expect(textoParaCentavos("")).toBeNull();
    expect(textoParaCentavos("abc")).toBeNull();
    expect(textoParaCentavos("-5")).toBeNull();
    expect(textoParaCentavos(".")).toBeNull();
  });
});

describe("faixa", () => {
  it("inverte quando de > até", () => {
    expect(faixaDeValor("100", "50")).toEqual({ min: 5000, max: 10000 });
  });
  it("filtra pelos limites (inclusive)", () => {
    const f = faixaDeValor("50", "100");
    expect(dentroDaFaixa(5000, f)).toBe(true);
    expect(dentroDaFaixa(10000, f)).toBe(true);
    expect(dentroDaFaixa(4999, f)).toBe(false);
    expect(dentroDaFaixa(10001, f)).toBe(false);
  });
  it("só mínimo, só máximo e sem faixa", () => {
    expect(dentroDaFaixa(1, faixaDeValor("", "10"))).toBe(true);
    expect(dentroDaFaixa(2000, faixaDeValor("", "10"))).toBe(false);
    expect(dentroDaFaixa(2000, faixaDeValor("10", ""))).toBe(true);
    expect(faixaAtiva(faixaDeValor("", ""))).toBe(false);
    expect(dentroDaFaixa(null, faixaDeValor("", ""))).toBe(true);
  });
});
