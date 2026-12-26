import { describe, expect, it } from "vitest";
import {
  descreverItens,
  descreverPagamentos,
  resumirVendas,
  rotuloForma,
  type VendaCaixa,
} from "@/lib/caixa-vendas";

const v = (o: Partial<VendaCaixa>): VendaCaixa => ({
  id: Math.random().toString(),
  total: 10000,
  status: "concluida",
  created_at: "2026-12-26T14:00:00",
  cliente_id: null,
  ...o,
});

describe("resumo das vendas do caixa", () => {
  it("conta clientes diferentes, novas, avulsas e ignora canceladas", () => {
    const r = resumirVendas([
      v({ cliente_id: "a", clientes: { created_at: "2026-01-10T10:00:00" } }),
      v({ cliente_id: "a", clientes: { created_at: "2026-01-10T10:00:00" }, total: 5000 }),
      v({ cliente_id: "b", clientes: { created_at: "2026-12-26T09:00:00" } }),
      v({ cliente_id: null }),
      v({ cliente_id: "c", status: "cancelada", total: 99999 }),
    ]);
    expect(r.qtd).toBe(4);
    expect(r.canceladas).toBe(1);
    expect(r.total).toBe(35000);
    expect(r.ticket).toBe(8750);
    expect(r.clientesDistintas).toBe(2);
    expect(r.clientesNovas).toBe(1);
    expect(r.semCliente).toBe(1);
  });
  it("soma por forma de pagamento sem as canceladas", () => {
    const r = resumirVendas([
      v({
        pagamentos_venda: [
          { forma_pagamento: "pix", valor: 4000 },
          { forma_pagamento: "dinheiro", valor: 6000 },
        ],
      }),
      v({ pagamentos_venda: [{ forma_pagamento: "pix", valor: 1000 }] }),
      v({ status: "cancelada", pagamentos_venda: [{ forma_pagamento: "pix", valor: 777 }] }),
    ]);
    expect(r.porForma).toEqual([
      { forma: "Dinheiro", valor: 6000 },
      { forma: "Pix", valor: 5000 },
    ]);
  });
  it("sem vendas não quebra", () => {
    const r = resumirVendas([]);
    expect(r).toMatchObject({ qtd: 0, total: 0, ticket: 0, clientesDistintas: 0 });
  });
  it("rótulos e descrições", () => {
    expect(rotuloForma("credito")).toBe("Cartão de crédito");
    expect(rotuloForma("")).toBe("Outros");
    expect(
      descreverItens([
        {
          quantidade: 2,
          produtos: { nome: "Vestido" },
          produto_variantes: { tamanho: "M", cor: "Azul" },
        },
        { quantidade: 1, produtos: { nome: "Blazer" } },
      ]),
    ).toBe("2× Vestido (M · Azul), 1× Blazer");
    expect(
      descreverPagamentos(
        [{ forma_pagamento: "credito", valor: 100, parcelas: 3 }],
        (c) => `R$ ${c}`,
      ),
    ).toBe("Cartão de crédito em 3x R$ 100");
  });
});
