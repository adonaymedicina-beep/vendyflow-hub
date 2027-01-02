/**
 * Filtro por valor ("de R$ X até R$ Y") usado nas telas de listagem.
 * Os campos aceitam o que a pessoa digita: "79,90", "79.90", "1.234,56", "R$ 50".
 */

/** Converte o texto digitado em centavos. Vazio ou inválido → null. */
export function textoParaCentavos(texto: string): number | null {
  let s = (texto ?? "").replace(/[R$\s]/gi, "");
  if (!s) return null;
  const temVirgula = s.includes(",");
  const temPonto = s.includes(".");
  if (temVirgula && temPonto) {
    // o separador decimal é o que aparece por último
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (temVirgula) {
    s = s.replace(",", ".");
  } else if (temPonto) {
    // "1.234" (milhar) ou "79.90" (decimal)
    const partes = s.split(".");
    if (partes.length > 2 || (partes.length === 2 && partes[1].length === 3))
      s = s.replace(/\./g, "");
  }
  if (!/^\d*\.?\d*$/.test(s) || s === ".") return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

export interface FaixaValor {
  /** centavos; null = sem limite */
  min: number | null;
  max: number | null;
}

/** Faixa a partir dos dois textos. Se "de" for maior que "até", inverte. */
export function faixaDeValor(minTxt: string, maxTxt: string): FaixaValor {
  let min = textoParaCentavos(minTxt);
  let max = textoParaCentavos(maxTxt);
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  return { min, max };
}

export function faixaAtiva(f: FaixaValor): boolean {
  return f.min !== null || f.max !== null;
}

/** true se o valor (em centavos) cabe na faixa. Sem faixa → sempre true. */
export function dentroDaFaixa(centavos: number | null | undefined, f: FaixaValor): boolean {
  if (!faixaAtiva(f)) return true;
  const v = Number(centavos ?? 0);
  if (f.min !== null && v < f.min) return false;
  if (f.max !== null && v > f.max) return false;
  return true;
}
