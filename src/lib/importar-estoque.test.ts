import { describe, expect, it } from "vitest";
import {
  ehFormatoEstoque,
  emLotes,
  lerPlanilhaEstoque,
  parseCsv,
  parseDinheiro,
  separarVariante,
} from "./importar-estoque";

const CAB =
  '"Produto";"SKU";"Código";"Categoria";"Marca";"Variante";"Preço";"Custo";"Estoque";"Mínimo";"Valor estoque (venda)"';

describe("parseCsv", () => {
  it("lê BOM, ponto e vírgula e aspas", () => {
    const m = parseCsv(
      `\uFEFF${CAB}\r\n"Blusa ""X""";"S1";"789";"";"";"M / ROSA";"109,90";"52,00";"3";"1";"329,70"\r\n`,
    );
    expect(m).toHaveLength(2);
    expect(m[1][0]).toBe('Blusa "X"');
    expect(m[1][6]).toBe("109,90");
  });
});

describe("parseDinheiro", () => {
  it("converte para centavos", () => {
    expect(parseDinheiro("109,90")).toBe(10990);
    expect(parseDinheiro("1.109,90")).toBe(110990);
    expect(parseDinheiro("109.90")).toBe(10990);
    expect(parseDinheiro("R$ 0,00")).toBe(0);
    expect(parseDinheiro("abc")).toBeNull();
    expect(parseDinheiro("")).toBeNull();
  });
});

describe("separarVariante", () => {
  it("separa tamanho e cor", () => {
    expect(separarVariante("M / PEROLA")).toEqual({ tamanho: "M", cor: "PEROLA" });
    expect(separarVariante("PEROLA / M")).toEqual({ tamanho: "M", cor: "PEROLA" });
    expect(separarVariante("—")).toEqual({ tamanho: "", cor: "" });
    expect(separarVariante("preto gg")).toEqual({ tamanho: "gg", cor: "preto" });
    expect(separarVariante("ROSA MOSQUETA")).toEqual({ tamanho: "", cor: "ROSA MOSQUETA" });
    expect(separarVariante("VITAMINA C")).toEqual({ tamanho: "", cor: "VITAMINA C" });
    expect(separarVariante("cor 550")).toEqual({ tamanho: "", cor: "cor 550" });
    expect(separarVariante("G")).toEqual({ tamanho: "G", cor: "" });
  });
});

describe("lerPlanilhaEstoque", () => {
  const csv = [
    CAB,
    '"Blusa A";"BA-1";"7891";"Blusa";"";"M / ROSA";"109,90";"52,00";"3";"1";"x"',
    '"Blusa A";"BA-2";"7892";"Blusa";"";"G / ROSA";"109,90";"52,00";"0";"1";"x"',
    '"Blusa A";"BA-3";"7893";"Blusa";"";"P / AZUL";"109,90";"52,00";"2";"0";"x"',
    '"Short Z";"";"2000";"";"";"—";"59,90";"0,00";"0";"0";"x"',
    '"Vestido";"V-1";"7895";"";"";"—";"0,00";"10,00";"2";"0";"x"',
    '"Calça";"C-1";"7896";"";"";"M";"89,90";"40,00";"-1";"0";"x"',
  ].join("\n");

  it("reconhece o formato", () => {
    expect(ehFormatoEstoque(parseCsv(csv))).toBe(true);
    expect(ehFormatoEstoque(parseCsv("a;b\n1;2"))).toBe(false);
  });

  it("agrupa por produto, ignora estoque zero e aponta erros", () => {
    const r = lerPlanilhaEstoque(parseCsv(csv));
    expect(r.produtos).toHaveLength(1);
    const p = r.produtos[0];
    expect(p.nome).toBe("Blusa A");
    expect(p.preco).toBe(10990);
    expect(p.custo).toBe(5200);
    expect(p.variantes.map((v) => v.codigo)).toEqual(["7891", "7893"]);
    expect(p.variantes[0]).toMatchObject({ tamanho: "M", cor: "ROSA", estoque: 3, minimo: 1 });
    expect(r.errosLinha.map((e) => e.linha)).toEqual([6, 7]);
    expect(r.totalLinhas).toBe(6);
  });
});

describe("emLotes", () => {
  it("divide a lista", () => {
    expect(emLotes([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
