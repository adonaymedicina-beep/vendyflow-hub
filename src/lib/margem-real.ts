/**
 * Margem real das vendas: (vendas − custo das mercadorias vendidas) ÷ vendas,
 * usando só itens com custo registrado. Poucos dados → null (usa o cadastro).
 */
export interface ItemVendaMargem {
  total: number;
  quantidade: number;
  custo_unitario: number | null;
}

/** Faturamento mínimo (com custo) para confiar na margem das vendas. */
export const MIN_VENDAS_BASE = 1000;
export const MIN_ITENS_BASE = 10;

export function margemDasVendas(
  itens: ItemVendaMargem[],
): { margem: number; vendas: number; itens: number } | null {
  let vendas = 0;
  let custo = 0;
  let n = 0;
  for (const i of itens) {
    const c = Number(i.custo_unitario ?? 0);
    const t = Number(i.total ?? 0);
    const q = Number(i.quantidade ?? 0);
    if (!(c > 0) || !(t > 0) || !(q > 0)) continue;
    vendas += t;
    custo += c * q;
    n += 1;
  }
  if (n < MIN_ITENS_BASE || vendas < MIN_VENDAS_BASE) return null;
  const margem = 1 - custo / vendas;
  if (!(margem > 0) || margem >= 1) return null;
  return { margem, vendas, itens: n };
}
