import { describe, expect, it } from "vitest";
import { margemDasVendas } from "./margem-real";

const item = (total: number, quantidade: number, custo: number | null) => ({
  total,
  quantidade,
  custo_unitario: custo,
});

describe("margemDasVendas", () => {
  it("pondera pelo que foi vendido", () => {
    // 10 itens: 1 produto caro de margem 50% (1000) + 9 de margem 20% (100 cada)
    const itens = [item(1000, 1, 500), ...Array.from({ length: 9 }, () => item(100, 1, 80))];
    const r = margemDasVendas(itens)!;
    // vendas 1900, custo 500 + 720 = 1220 → margem 35,79%
    expect(r.margem).toBeCloseTo(1 - 1220 / 1900, 5);
    expect(r.itens).toBe(10);
  });
  it("ignora itens sem custo e devolve null com pouca base", () => {
    expect(margemDasVendas([item(500, 1, null), item(300, 1, 100)])).toBeNull();
    const poucos = Array.from({ length: 12 }, () => item(10, 1, 6));
    expect(margemDasVendas(poucos)).toBeNull(); // 120 de vendas < mínimo
  });
});
