/**
 * Procura produto/variação por código lido (leitor USB, câmera ou digitado).
 * Ordem: código da variação (peça exata) → código do produto (EAN, código de
 * barras ou SKU). No segundo caso, se o produto tem várias variações, quem chama
 * precisa perguntar qual.
 */
export type AchouCodigo = { produto: any; variante: any | null };

const norm = (v: unknown) => String(v ?? "").trim();

export function acharPorCodigo(produtos: any[], codigo: string): AchouCodigo | null {
  const code = norm(codigo);
  if (!code) return null;
  const lista = produtos ?? [];
  for (const p of lista) {
    const vs = p.variantes ?? p.produto_variantes ?? [];
    const v = vs.find((x: any) => norm(x.ean) === code);
    if (v) return { produto: p, variante: v };
  }
  const low = code.toLowerCase();
  for (const p of lista) {
    if (
      norm(p.ean) === code ||
      norm(p.codigo_barras) === code ||
      norm(p.sku).toLowerCase() === low
    ) {
      return { produto: p, variante: null };
    }
  }
  return null;
}

/** A busca de texto também encontra por código (produto ou variação). */
export function bateBusca(produto: any, q: string): boolean {
  const t = q.trim().toLowerCase();
  if (!t) return true;
  if (
    String(produto.nome ?? "")
      .toLowerCase()
      .includes(t)
  )
    return true;
  if (produto.sku && String(produto.sku).toLowerCase().includes(t)) return true;
  if (norm(produto.ean).includes(t) || norm(produto.codigo_barras).includes(t)) return true;
  const vs = produto.variantes ?? produto.produto_variantes ?? [];
  return vs.some((v: any) => norm(v.ean).includes(t));
}
