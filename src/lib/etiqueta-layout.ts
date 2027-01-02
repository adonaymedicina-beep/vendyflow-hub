/**
 * Regras de layout das etiquetas: folhas, grade, perfis por tamanho e frase da loja.
 * Tudo em milímetros. Funções puras (testadas em etiqueta-layout.test.ts).
 */

export type Folha = {
  key: "A4" | "A5" | "Carta" | "Rolo" | "Adesiva";
  label: string;
  /** valor do CSS @page size (folhas); o rolo usa o tamanho da própria etiqueta */
  pageSize: string;
  w: number;
  h: number;
  /** folha de etiquetas adesivas pré-cortadas: célula fixa, margens e espaços medidos na folha */
  adesiva?: {
    w: number;
    h: number;
    cols: number;
    rows: number;
    /** folga do papel até a primeira etiqueta (mm), medida na folha real */
    left: number;
    top: number;
    /** espaço entre etiquetas (mm) */
    gapH: number;
    gapV: number;
  };
};

export const FOLHAS: Folha[] = [
  { key: "A4", label: "A4 (210×297)", pageSize: "A4", w: 210, h: 297 },
  { key: "A5", label: "A5 (148×210)", pageSize: "A5", w: 148, h: 210 },
  { key: "Carta", label: "Carta (216×279)", pageSize: "letter", w: 216, h: 279 },
  { key: "Rolo", label: "Rolo contínuo", pageSize: "", w: 0, h: 0 },
  {
    key: "Adesiva",
    label: "A4 adesiva 9022 (31×17 · 96 por folha)",
    pageSize: "A4",
    w: 210,
    h: 297,
    adesiva: { w: 31, h: 16.6, cols: 6, rows: 16, left: 5, top: 14, gapH: 2.8, gapV: 0.4 },
  },
];

export const TAMANHOS = ["31×17 mm", "33×22 mm", "40×60 mm", "50×30 mm", "60×40 mm", "100×50 mm"];

/** margem da folha e espaço entre etiquetas (mm) */
export const MARGEM_FOLHA = 3;
export const ESPACO_ENTRE = 1;

export function parseTamanho(t: string): { w: number; h: number } {
  const m = t.match(/(\d+)\D+(\d+)/);
  return m ? { w: +m[1], h: +m[2] } : { w: 40, h: 60 };
}

/** Quantas colunas e linhas cabem na folha (mínimo 1 de cada). */
export function calcGrade(folha: Folha, wMm: number, hMm: number) {
  if (folha.key === "Rolo") return { cols: 1, rows: 1, porFolha: 1 };
  if (folha.adesiva) {
    const { cols, rows } = folha.adesiva;
    return { cols, rows, porFolha: cols * rows };
  }
  const cols = Math.max(
    1,
    Math.floor((folha.w - 2 * MARGEM_FOLHA + ESPACO_ENTRE) / (wMm + ESPACO_ENTRE)),
  );
  const rows = Math.max(
    1,
    Math.floor((folha.h - 2 * MARGEM_FOLHA + ESPACO_ENTRE) / (hMm + ESPACO_ENTRE)),
  );
  return { cols, rows, porFolha: cols * rows };
}

/** Folga do papel até a primeira etiqueta da folha adesiva (medida na folha real). */
export function margemAdesiva(folha: Folha) {
  const a = folha.adesiva;
  if (!a) return { left: 0, top: 0 };
  return { left: a.left, top: a.top };
}

export type Perfil = "vertical" | "horizontal" | "mini" | "adesiva";

/** Em pé (40×60), deitada (60×40, 50×30, 100×50) ou minúscula (33×22). */
export function perfilEtiqueta(wMm: number, hMm: number): Perfil {
  if (hMm >= wMm * 1.2) return "vertical";
  if (hMm < 20) return "adesiva"; // 31×17: só nome, código de barras e preço
  if (hMm < 26) return "mini";
  return "horizontal";
}

/** Fator de escala em relação ao desenho base de cada perfil. */
export function escalaEtiqueta(wMm: number, hMm: number): number {
  const p = perfilEtiqueta(wMm, hMm);
  if (p === "vertical") return Math.min(wMm / 40, hMm / 60);
  if (p === "horizontal") return Math.min(wMm / 60, hMm / 40);
  if (p === "adesiva") return Math.min(wMm / 31, hMm / 17);
  return Math.min(wMm / 33, hMm / 22);
}

/** Frase padrão da Lupink; outras lojas começam sem frase e preenchem a sua. */
export const FRASE_LUPINK = "Realçar sua beleza e\nelevar sua autoestima";

export function fraseInicial(storeName: string | null | undefined, settings: unknown): string {
  const s = (settings && typeof settings === "object" ? settings : {}) as Record<string, unknown>;
  if (typeof s.etiqueta_frase === "string") return s.etiqueta_frase;
  return /lupink/i.test(storeName || "") ? FRASE_LUPINK : "";
}

/** Valor do preço sem o "R$" (ex.: 10990 → "109,90"). Entrada em centavos. */
export function precoSemSimbolo(centavos: number | null | undefined): string {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format((centavos || 0) / 100);
}

/** Caminho do storage (logos/..) precisa de URL assinada; http/data/blob vale como está. */
export function logoPrecisaAssinar(valor: string | null | undefined): boolean {
  return !!valor && !/^(https?:|data:|blob:)/i.test(valor);
}

/**
 * Folha padrão de uma categoria: o que a loja escolheu para ela; se não escolheu,
 * cosméticos saem na adesiva 31×17. null = sem padrão (usa a folha que estiver escolhida).
 */
export function folhaDaCategoria(
  categoriaId: string | null,
  nome: string | null | undefined,
  escolhas: Record<string, string> | null | undefined,
): string | null {
  if (categoriaId && escolhas && escolhas[categoriaId]) {
    return FOLHAS.some((f) => f.key === escolhas[categoriaId]) ? escolhas[categoriaId] : null;
  }
  return nome && /cosm/i.test(nome) ? "Adesiva" : null;
}
