import { describe, expect, it } from "vitest";
import { montarRelatorio, relatorioCsv, type Bipado, type VarianteEstoque } from "./contagem";

const v = (id: string, nome: string, estoque: number, preco = 1000): VarianteEstoque => ({
  variante_id: id,
  produto_id: "p" + id,
  nome,
  rotulo: "M",
  ean: "789" + id,
  sku: "S" + id,
  estoque,
  preco,
});
const b = (id: string, conferido: number, saldo: number): Bipado => ({
  produto_id: "p" + id,
  variante_id: id,
  nome: "Produto " + id,
  ean: "789" + id,
  saldo_atual: saldo,
  conferido,
});

describe("montarRelatorio", () => {
  const estoque = [
    v("1", "Blusa", 3),
    v("2", "Calça", 2),
    v("3", "Saia", 5, 2000),
    v("4", "Zerado", 0),
  ];
  const r = montarRelatorio(estoque, { "1": b("1", 3, 3), "2": b("2", 1, 2) });
  it("não encontrados = com estoque e sem bip (ignora estoque zero)", () => {
    expect(r.naoEncontrados.map((x) => x.variante_id)).toEqual(["3"]);
    expect(r.pecasNaoEncontradas).toBe(5);
    expect(r.valorNaoEncontrado).toBe(10000);
  });
  it("separa o que bateu do que divergiu", () => {
    expect(r.okQtd).toBe(1);
    expect(r.divergencias).toHaveLength(1);
    expect(r.divergencias[0]).toMatchObject({ sistema: 2, contado: 1, diferenca: -1 });
  });
  it("totais de peças", () => {
    expect(r.pecasSistema).toBe(10);
    expect(r.pecasContadas).toBe(4);
  });
  it("bipou peça que o sistema tem com estoque zero: vira sobra", () => {
    const r2 = montarRelatorio(estoque, { "4": b("4", 2, 0) });
    expect(r2.divergencias[0]).toMatchObject({ diferenca: 2 });
  });
  it("CSV traz as duas listas", () => {
    const csv = relatorioCsv(r);
    expect(csv).toContain("NAO ENCONTRADOS");
    expect(csv).toContain('"Saia";"M"');
    expect(csv).toContain("DIVERGENCIAS");
  });
});
