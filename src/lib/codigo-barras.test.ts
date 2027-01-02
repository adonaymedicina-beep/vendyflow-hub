import { describe, expect, it } from "vitest";
import { acharPorCodigo, bateBusca } from "./codigo-barras";

const vestido = {
  id: "p1",
  nome: "Vestido Midi",
  sku: "VM-01",
  ean: "2000000000017",
  codigo_barras: "7890000000001",
  variantes: [
    { id: "v1", tamanho: "P", ean: "2010000000014" },
    { id: "v2", tamanho: "M", ean: "2010000000021" },
  ],
};
const bolsa = {
  id: "p2",
  nome: "Bolsa",
  sku: "BL-9",
  ean: "2000000000024",
  variantes: [{ id: "v3" }],
};

describe("acharPorCodigo", () => {
  it("código da variação devolve a peça exata", () => {
    const r = acharPorCodigo([bolsa, vestido], "2010000000021");
    expect(r?.produto.id).toBe("p1");
    expect(r?.variante.id).toBe("v2");
  });
  it("EAN, código de barras ou SKU do produto devolvem só o produto", () => {
    for (const c of ["2000000000017", "7890000000001", "vm-01", " 2000000000017 "]) {
      const r = acharPorCodigo([vestido], c);
      expect(r?.produto.id).toBe("p1");
      expect(r?.variante).toBeNull();
    }
  });
  it("código desconhecido ou vazio não acha nada", () => {
    expect(acharPorCodigo([vestido], "999")).toBeNull();
    expect(acharPorCodigo([vestido], "  ")).toBeNull();
  });
});

describe("bateBusca", () => {
  it("acha por nome, sku, ean do produto e ean da variação", () => {
    expect(bateBusca(vestido, "midi")).toBe(true);
    expect(bateBusca(vestido, "vm-")).toBe(true);
    expect(bateBusca(vestido, "7890000")).toBe(true);
    expect(bateBusca(vestido, "2010000000014")).toBe(true);
    expect(bateBusca(bolsa, "vestido")).toBe(false);
    expect(bateBusca(bolsa, "")).toBe(true);
  });
});
