/**
 * Contagem de estoque: compara o que foi bipado com o que o sistema diz ter em estoque.
 * Tudo que tem estoque e não foi bipado é "não encontrado" (provavelmente não existe mais).
 */

export type VarianteEstoque = {
  variante_id: string;
  produto_id: string;
  nome: string; // nome do produto
  rotulo: string; // cor · tamanho
  ean: string;
  sku: string;
  estoque: number;
  /** centavos */
  preco: number;
};

export type Bipado = {
  produto_id: string;
  variante_id: string;
  nome: string;
  ean: string;
  /** estoque que o sistema tinha quando bipou */
  saldo_atual: number;
  conferido: number;
};

export type Divergencia = {
  variante_id: string;
  nome: string;
  ean: string;
  sistema: number;
  contado: number;
  /** contado − sistema (negativo = faltou, positivo = sobrou) */
  diferenca: number;
};

export type RelatorioContagem = {
  /** estoque > 0 e nada bipado */
  naoEncontrados: VarianteEstoque[];
  divergencias: Divergencia[];
  okQtd: number;
  pecasSistema: number;
  pecasContadas: number;
  pecasNaoEncontradas: number;
  /** valor (centavos) das peças não encontradas, a preço de venda */
  valorNaoEncontrado: number;
};

export function montarRelatorio(
  estoque: VarianteEstoque[],
  bipados: Record<string, Bipado>,
): RelatorioContagem {
  const porId = new Map(estoque.map((v) => [v.variante_id, v]));
  const naoEncontrados = estoque
    .filter((v) => v.estoque > 0 && !bipados[v.variante_id])
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR") || a.rotulo.localeCompare(b.rotulo));

  const divergencias: Divergencia[] = [];
  let okQtd = 0;
  let pecasContadas = 0;
  for (const b of Object.values(bipados)) {
    const atual = porId.get(b.variante_id);
    const sistema = atual ? atual.estoque : b.saldo_atual;
    pecasContadas += b.conferido;
    if (b.conferido === sistema) okQtd += 1;
    else
      divergencias.push({
        variante_id: b.variante_id,
        nome: atual ? `${atual.nome}${atual.rotulo ? " · " + atual.rotulo : ""}` : b.nome,
        ean: atual?.ean || b.ean,
        sistema,
        contado: b.conferido,
        diferenca: b.conferido - sistema,
      });
  }
  divergencias.sort((a, b) => a.diferenca - b.diferenca);

  return {
    naoEncontrados,
    divergencias,
    okQtd,
    pecasSistema: estoque.reduce((s, v) => s + Math.max(0, v.estoque), 0),
    pecasContadas,
    pecasNaoEncontradas: naoEncontrados.reduce((s, v) => s + v.estoque, 0),
    valorNaoEncontrado: naoEncontrados.reduce((s, v) => s + v.estoque * v.preco, 0),
  };
}

const csvCel = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;

/** CSV (Excel BR: separador ;) com as duas listas do relatório. */
export function relatorioCsv(r: RelatorioContagem): string {
  const linhas: string[] = [];
  linhas.push("NAO ENCONTRADOS (estoque no sistema, nada bipado)");
  linhas.push(
    ["Produto", "Variação", "Código de barras", "SKU", "Estoque", "Preço venda"]
      .map(csvCel)
      .join(";"),
  );
  for (const v of r.naoEncontrados)
    linhas.push(
      [v.nome, v.rotulo, v.ean, v.sku, v.estoque, (v.preco / 100).toFixed(2).replace(".", ",")]
        .map(csvCel)
        .join(";"),
    );
  linhas.push("");
  linhas.push("DIVERGENCIAS (bipado diferente do estoque)");
  linhas.push(
    ["Produto", "Código de barras", "Sistema", "Contado", "Diferença"].map(csvCel).join(";"),
  );
  for (const d of r.divergencias)
    linhas.push([d.nome, d.ean, d.sistema, d.contado, d.diferenca].map(csvCel).join(";"));
  return "\ufeff" + linhas.join("\r\n");
}
