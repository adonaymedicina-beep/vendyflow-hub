/**
 * Importação de produtos no formato do "Relatório de estoque" do próprio Vendy360.
 * Colunas: Produto; SKU; Código; Categoria; Marca; Variante; Preço; Custo; Estoque; Mínimo
 * (a coluna "Valor estoque (venda)" é calculada e é ignorada).
 * Uma linha = uma variação. Linhas com o mesmo nome de produto viram 1 produto.
 */

export type LinhaBruta = Record<string, string>;

export interface VarianteImportacao {
  linha: number;
  sku: string;
  codigo: string;
  tamanho: string;
  cor: string;
  estoque: number;
  minimo: number | null;
}

export interface ProdutoImportacao {
  nome: string;
  preco: number; // centavos
  custo: number; // centavos
  categoria: string;
  marca: string;
  variantes: VarianteImportacao[];
}

export interface ErroLinha {
  linha: number;
  motivo: string;
}

export interface PlanilhaLida {
  produtos: ProdutoImportacao[];
  errosLinha: ErroLinha[];
  totalLinhas: number;
  precosDivergentes: number;
  /** linhas repetidas (mesmo produto, tamanho e cor) que foram somadas em uma só */
  variacoesJuntadas: number;
}

const semAcento = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** Lê CSV (BOM, separador ; ou , e campos entre aspas). */
export function parseCsv(texto: string): string[][] {
  const t = texto.replace(/^\uFEFF/, "");
  const primeira = t.split(/\r?\n/, 1)[0] ?? "";
  const sep =
    (primeira.match(/;/g)?.length ?? 0) >= (primeira.match(/,/g)?.length ?? 0) ? ";" : ",";
  const linhas: string[][] = [];
  let campo = "";
  let linha: string[] = [];
  let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          campo += '"';
          i++;
        } else aspas = false;
      } else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) {
      linha.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo);
      campo = "";
      if (linha.some((x) => x.trim() !== "")) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((x) => x.trim() !== "")) linhas.push(linha);
  return linhas;
}

/** "109,90" | "1.109,90" | "109.90" | "R$ 109,90" → centavos. null se inválido. */
export function parseDinheiro(valor: string): number | null {
  let s = String(valor ?? "")
    .replace(/R\$/gi, "")
    .replace(/\s/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}

const TAMANHO = /^(pp|p|m|g|gg|xg|xgg|eg|egg|u|unico|unica|único|única|\d{2})$/i;
const ehTamanho = (s: string) => TAMANHO.test(semAcento(s));

/** "M / PEROLA" → tamanho M, cor PEROLA. "—" → sem variação. "preto gg" → cor preto, tamanho gg. */
export function separarVariante(v: string): { tamanho: string; cor: string } {
  const s = String(v ?? "").trim();
  if (!s || /^[—–-]+$/.test(s)) return { tamanho: "", cor: "" };
  if (s.includes("/")) {
    const [a, ...resto] = s.split("/").map((x) => x.trim());
    const b = resto.join(" / ");
    if (!ehTamanho(a) && ehTamanho(b)) return { tamanho: b, cor: a };
    return { tamanho: a, cor: b };
  }
  if (ehTamanho(s)) return { tamanho: s, cor: "" };
  const partes = s.split(/\s+/);
  if (partes.length > 1 && ehTamanho(partes[partes.length - 1])) {
    return { tamanho: partes[partes.length - 1], cor: partes.slice(0, -1).join(" ") };
  }
  return { tamanho: "", cor: s };
}

const COLUNAS: Record<string, string[]> = {
  produto: ["produto", "nome", "nome do produto"],
  sku: ["sku"],
  codigo: ["codigo", "codigo de barras", "ean"],
  categoria: ["categoria"],
  marca: ["marca"],
  variante: ["variante", "variacao"],
  preco: ["preco", "valor de venda", "preco de venda"],
  custo: ["custo", "valor de custo", "preco de custo"],
  estoque: ["estoque", "quantidade"],
  minimo: ["minimo", "estoque minimo"],
};

function mapearCabecalho(cabecalho: string[]): Record<string, number> | null {
  const norm = cabecalho.map(semAcento);
  const mapa: Record<string, number> = {};
  for (const [campo, nomes] of Object.entries(COLUNAS)) {
    const i = norm.findIndex((h) => nomes.includes(h));
    if (i >= 0) mapa[campo] = i;
  }
  // formato reconhecido: precisa de produto, variante, preço e estoque
  if (mapa.produto === undefined || mapa.preco === undefined || mapa.estoque === undefined)
    return null;
  if (mapa.variante === undefined && mapa.codigo === undefined) return null;
  return mapa;
}

/** true se a primeira linha tem as colunas do relatório de estoque. */
export function ehFormatoEstoque(matriz: string[][]): boolean {
  return matriz.length > 0 && mapearCabecalho(matriz[0]) !== null;
}

/** Converte a planilha (matriz de textos, com cabeçalho) em produtos prontos para enviar. */
export function lerPlanilhaEstoque(matriz: string[][]): PlanilhaLida {
  const mapa = mapearCabecalho(matriz[0] ?? []);
  if (!mapa) throw new Error("Formato não reconhecido");
  const pega = (l: string[], campo: string) =>
    mapa[campo] === undefined ? "" : String(l[mapa[campo]] ?? "").trim();

  const grupos = new Map<string, ProdutoImportacao>();
  const precos = new Map<string, Set<string>>();
  const errosLinha: ErroLinha[] = [];

  for (let i = 1; i < matriz.length; i++) {
    const l = matriz[i];
    const linha = i + 1;
    const nome = pega(l, "produto");
    if (!nome) {
      errosLinha.push({ linha, motivo: "Produto sem nome" });
      continue;
    }
    const estoqueTxt = pega(l, "estoque").replace(",", ".");
    const estoque = estoqueTxt === "" ? 0 : Number(estoqueTxt);
    if (!Number.isInteger(estoque)) {
      errosLinha.push({ linha, motivo: `Estoque inválido: "${pega(l, "estoque")}"` });
      continue;
    }
    // regra: estoque zerado não é cadastrado
    if (estoque === 0) continue;
    if (estoque < 0) {
      errosLinha.push({ linha, motivo: "Estoque negativo" });
      continue;
    }
    const preco = parseDinheiro(pega(l, "preco"));
    if (preco === null || preco <= 0) {
      errosLinha.push({ linha, motivo: `Preço inválido: "${pega(l, "preco")}"` });
      continue;
    }
    const custoTxt = pega(l, "custo");
    const custo = custoTxt === "" ? 0 : parseDinheiro(custoTxt);
    if (custo === null || custo < 0) {
      errosLinha.push({ linha, motivo: `Custo inválido: "${custoTxt}"` });
      continue;
    }
    const minTxt = pega(l, "minimo");
    const minimo = minTxt === "" ? null : Number(minTxt.replace(",", "."));
    if (minimo !== null && (!Number.isInteger(minimo) || minimo < 0)) {
      errosLinha.push({ linha, motivo: `Mínimo inválido: "${minTxt}"` });
      continue;
    }

    const chave = semAcento(nome);
    let prod = grupos.get(chave);
    if (!prod) {
      prod = {
        nome,
        preco,
        custo,
        categoria: pega(l, "categoria"),
        marca: pega(l, "marca"),
        variantes: [],
      };
      grupos.set(chave, prod);
      precos.set(chave, new Set());
    }
    precos.get(chave)!.add(`${preco}|${custo}`);
    if (!prod.categoria) prod.categoria = pega(l, "categoria");
    if (!prod.marca) prod.marca = pega(l, "marca");
    const { tamanho, cor } = separarVariante(pega(l, "variante"));
    prod.variantes.push({
      linha,
      sku: pega(l, "sku"),
      codigo: pega(l, "codigo").replace(/\s/g, ""),
      tamanho,
      cor,
      estoque,
      minimo,
    });
  }

  // Variação repetida (mesmo tamanho e cor) vira uma só, somando o estoque; com mais de uma
  // variação, a que veio sem tamanho e cor recebe "Único" (o cadastro exige um dos dois).
  let juntadas = 0;
  for (const prod of grupos.values()) {
    if (prod.variantes.length > 1) {
      for (const v of prod.variantes) if (!v.tamanho && !v.cor) v.cor = "Único";
    }
    const vistas = new Map<string, VarianteImportacao>();
    const unicas: VarianteImportacao[] = [];
    for (const v of prod.variantes) {
      const k = `${semAcento(v.tamanho)}|${semAcento(v.cor)}`;
      const ja = vistas.get(k);
      if (!ja) {
        vistas.set(k, v);
        unicas.push(v);
      } else {
        ja.estoque += v.estoque;
        if (v.minimo !== null) ja.minimo = Math.max(ja.minimo ?? 0, v.minimo);
        juntadas++;
      }
    }
    prod.variantes = unicas;
  }

  let precosDivergentes = 0;
  for (const s of precos.values()) if (s.size > 1) precosDivergentes++;

  return {
    produtos: [...grupos.values()],
    errosLinha,
    totalLinhas: Math.max(0, matriz.length - 1),
    precosDivergentes,
    variacoesJuntadas: juntadas,
  };
}

/** Divide em lotes para não estourar o tempo de uma chamada. */
export function emLotes<T>(itens: T[], tamanho: number): T[][] {
  const r: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) r.push(itens.slice(i, i + tamanho));
  return r;
}
