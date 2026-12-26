import { describe, expect, it } from "vitest";
import {
  aplicarOfertasAceitas,
  avaliarOfertas,
  descontoMaximoSeguro,
  sugerirCombinam,
  sugerirParaCompletar,
  type ItemCarrinho,
  type OfertaPdv,
} from "./ofertas-pdv";

const of10: OfertaPdv = {
  id: "v1",
  tipo: "valor",
  nome: "10% acima de R$ 200",
  valor_minimo: 20000,
  qtd_minima: null,
  desconto_percent: 10,
  margem_piso_percent: 10,
};
const ofQtd: OfertaPdv = {
  id: "q1",
  tipo: "quantidade",
  nome: "2ª peça 15%",
  valor_minimo: null,
  qtd_minima: 2,
  desconto_percent: 15,
  margem_piso_percent: 10,
};
const item = (produto: string, preco: number, qtd = 1): ItemCarrinho => ({
  produto_id: produto,
  variante_id: produto + "-v",
  preco_unitario: preco,
  quantidade: qtd,
  desconto_tipo: "percent",
  desconto_valor: 0,
});
const custos = { a: 5000, b: 4000, c: 9800 };

describe("descontoMaximoSeguro", () => {
  it("respeita custo + piso e é 0 sem custo", () => {
    // preço 100, custo 50, piso 10% → líquido mínimo 55 → máx 45%
    expect(descontoMaximoSeguro(10000, 5000, 10)).toBe(45);
    expect(descontoMaximoSeguro(10000, undefined, 10)).toBe(0);
    expect(descontoMaximoSeguro(10000, 9500, 10)).toBe(0);
  });
});

describe("avaliarOfertas", () => {
  it("mostra quanto falta, libera e marca aplicada", () => {
    const sem = new Set<string>();
    let s = avaliarOfertas([of10], [item("a", 18500)], custos, sem);
    expect(s[0]).toMatchObject({ estado: "faltam", falta: 1500 });
    s = avaliarOfertas([of10], [item("a", 18500), item("b", 3000)], custos, sem);
    expect(s[0].estado).toBe("liberada");
    s = avaliarOfertas([of10], [item("a", 18500), item("b", 3000)], custos, new Set(["v1"]));
    expect(s[0].estado).toBe("aplicada");
  });
  it("oferta de quantidade avisa quando falta 1 peça", () => {
    const s = avaliarOfertas([ofQtd], [item("a", 10000)], custos, new Set());
    expect(s[0]).toMatchObject({ estado: "faltam", falta: 1 });
  });
});

describe("aplicarOfertasAceitas", () => {
  it("aplica 10% em todos os itens e remove quando o carrinho não qualifica mais", () => {
    const cart = [item("a", 15000), item("b", 6000)];
    const ap = aplicarOfertasAceitas([of10], cart, custos, new Set(["v1"]));
    expect(ap.map((i) => i.desconto_valor)).toEqual([10, 10]);
    expect(ap[0].oferta_id).toBe("v1");
    const menor = aplicarOfertasAceitas([of10], [ap[0]], custos, new Set(["v1"]));
    expect(menor[0].desconto_valor).toBe(0);
    expect(menor[0].oferta_id).toBeNull();
  });
  it("não passa do piso de margem e ignora item sem custo", () => {
    const cart = [item("c", 10000), item("x", 15000)]; // c: custo 9800 → piso estoura; x sem custo
    const ap = aplicarOfertasAceitas([of10], cart, custos, new Set(["v1"]));
    expect(ap.map((i) => i.desconto_valor)).toEqual([0, 0]);
  });
  it("2ª peça: desconto só na mais barata e devolve o mesmo array se nada muda", () => {
    const cart = [item("a", 12000), item("b", 8000)];
    const ap = aplicarOfertasAceitas([ofQtd], cart, custos, new Set(["q1"]));
    expect(ap.map((i) => i.desconto_valor)).toEqual([0, 15]);
    expect(aplicarOfertasAceitas([ofQtd], ap, custos, new Set(["q1"]))).toBe(ap);
  });
  it("2 peças iguais na mesma linha: desconto proporcional a 1 unidade", () => {
    const ap = aplicarOfertasAceitas([ofQtd], [item("a", 10000, 2)], custos, new Set(["q1"]));
    expect(ap[0].desconto_valor).toBe(7.5);
  });
  it("não mexe em desconto manual em reais", () => {
    const cart = [{ ...item("a", 25000), desconto_tipo: "reais", desconto_valor: 20 }];
    const ap = aplicarOfertasAceitas([of10], cart, custos, new Set(["v1"]));
    expect(ap).toBe(cart);
  });
});

describe("sugestões", () => {
  const cand = [
    { id: "p1", preco_venda: 5000, estoque: 3 },
    { id: "p2", preco_venda: 2000, estoque: 0 },
    { id: "p3", preco_venda: 1800, estoque: 4 },
  ];
  it("combinam: ordena por co-ocorrência e ignora sem estoque e o que já está no carrinho", () => {
    const co = { a: { p1: 2, p2: 9, p3: 5, a: 1 } };
    expect(sugerirCombinam(["a"], co, cand).map((p) => p.id)).toEqual(["p3", "p1"]);
  });
  it("completar: preço entre a falta e o dobro", () => {
    expect(sugerirParaCompletar(1500, ["a"], cand).map((p) => p.id)).toEqual(["p3"]);
  });
});
