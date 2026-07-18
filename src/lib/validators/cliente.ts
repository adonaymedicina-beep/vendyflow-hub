import { z } from "zod";

const soDigitos = (s: string) => s.replace(/\D/g, "");

function cpfValido(cpf: string): boolean {
  const d = soDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (fatorInicial: number) => {
    let soma = 0;
    for (let i = 0; i < fatorInicial - 1; i++) soma += Number(d[i]) * (fatorInicial - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return calc(10) === Number(d[9]) && calc(11) === Number(d[10]);
}

function cnpjValido(cnpj: string): boolean {
  const d = soDigitos(cnpj);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calc = (tam: number) => {
    const pesos =
      tam === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = pesos.reduce((acc, p, i) => acc + Number(d[i]) * p, 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

export const clienteSchema = z.object({
  nome: z.string().trim().min(2, "Nome muito curto").max(100),
  documento: z
    .string()
    .optional()
    .refine((v) => !v || cpfValido(v) || cnpjValido(v), "CPF ou CNPJ inválido"),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  whatsapp: z
    .string()
    .optional()
    .refine(
      (v) => !v || /^\d{10,11}$/.test(soDigitos(v)),
      "Telefone deve ter DDD + 8 ou 9 dígitos",
    ),
  limite_credito: z
    .number()
    .int("Use centavos inteiros")
    .nonnegative("Limite não pode ser negativo")
    .optional(),
});

export type ClienteInput = z.infer<typeof clienteSchema>;

/** Formata CPF/CNPJ para exibição (baseado no comprimento). */
export function formatarDocumento(v: string): string {
  const d = soDigitos(v).slice(0, 14);
  if (d.length <= 11) {
    return d
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1-$2");
  }
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

/** Formata telefone brasileiro (10 ou 11 dígitos). */
export function formatarTelefone(v: string): string {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 10) {
    return d.replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
  }
  return d.replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
}

export const soDigitosExport = soDigitos;
