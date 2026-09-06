/**
 * VENDY360-DOC — Formatadores
 * Arquivo: src/lib/format.ts
 *
 * Funções de formatação monetária, datas e telefones (pt-BR).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

// Formatadores PT-BR

export function formatBRL(cents: number | null | undefined): string {
  const value = (cents ?? 0) / 100;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatNumber(value: number | null | undefined): string {
  return new Intl.NumberFormat("pt-BR").format(value ?? 0);
}

export function formatDate(input: string | Date | null | undefined): string {
  if (!input) return "";
  const d = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(input: string | Date | null | undefined): string {
  if (!input) return "";
  const d = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/**
 * Data em YYYY-MM-DD no fuso de operação (America/Sao_Paulo).
 *
 * NÃO troque por `.toISOString().slice(0, 10)`: toISOString converte para UTC.
 * Em UTC-3 isso joga todo horário a partir das 21h para o dia seguinte, e o
 * endOfMonth() (23:59:59 local) vira o dia 1º do mês seguinte — foi o que
 * fazia os totais mensais do financeiro incluírem o primeiro dia do mês
 * seguinte.
 *
 * O fuso é fixo porque é o mesmo que o banco usa para decidir "hoje"
 * (now() AT TIME ZONE 'America/Sao_Paulo' em bater_ponto e afins).
 */
export function toDateISO(input?: Date | null): string {
  const d = input ?? new Date();
  // en-CA formata como YYYY-MM-DD, que é o literal aceito pelo Postgres.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function formatPhone(value: string | null | undefined): string {
  if (!value) return "";
  const digits = value.replace(/\D/g, "");
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return value;
}

export function formatCPF(value: string | null | undefined): string {
  if (!value) return "";
  const d = value.replace(/\D/g, "");
  if (d.length !== 11) return value;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function formatCNPJ(value: string | null | undefined): string {
  if (!value) return "";
  const d = value.replace(/\D/g, "");
  if (d.length !== 14) return value;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

export function formatDocument(value: string | null | undefined): string {
  if (!value) return "";
  const d = value.replace(/\D/g, "");
  return d.length === 14 ? formatCNPJ(value) : formatCPF(value);
}

export function onlyDigits(value: string | null | undefined): string {
  return (value ?? "").replace(/\D/g, "");
}
