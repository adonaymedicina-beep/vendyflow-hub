/** Regras da busca de cliente (nome, WhatsApp, CPF, e-mail). */

/** Tira caracteres que quebram o filtro do banco (vírgula, parênteses, curingas). */
export function limparTermo(t: string) {
  return t
    .replace(/[,()%*_\\"']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Monta o filtro do banco: cada palavra do nome (em qualquer ordem), ou e-mail,
 * ou os dígitos no WhatsApp/CPF. Devolve null se o texto for curto demais (menos de 2 letras).
 */
export function montarFiltroBusca(termo: string): string | null {
  const t = limparTermo(termo);
  if (t.length < 2) return null;
  const palavras = t.split(" ").filter(Boolean);
  const partes: string[] = [];
  partes.push(
    palavras.length === 1
      ? `nome.ilike.%${palavras[0]}%`
      : `and(${palavras.map((p) => `nome.ilike.%${p}%`).join(",")})`,
  );
  partes.push(`email.ilike.%${t}%`);
  const digitos = t.replace(/\D/g, "");
  if (digitos.length >= 3) {
    partes.push(`whatsapp.ilike.%${digitos}%`);
    partes.push(`documento.ilike.%${digitos}%`);
    if (/[.\-]/.test(t)) partes.push(`documento.ilike.%${t}%`);
  }
  return partes.join(",");
}
