export type ClienteImportData = {
  nome: string;
  documento: string | null;
  email: string | null;
  whatsapp: string | null;
  data_nascimento: string | null;
};

export type ClienteImportResult =
  | { ok: true; data: ClienteImportData }
  | { ok: false; erro: string };

export function soDigitos(v: unknown): string {
  return String(v ?? "").replace(/\D/g, "");
}

function cleanText(v: unknown): string {
  return String(v ?? "")
    .trim()
    .replace(/\s+/g, " ");
}

function normalizeYear(rawYear: string): number | null {
  if (/^\d{4}$/.test(rawYear)) return Number(rawYear);

  // Alguns CSVs exportados pelo Excel/Sheets chegam como 19685 ou 20004.
  // Nesses casos, preserva século + os 2 últimos dígitos: 19685 -> 1985.
  if (/^(19|20)\d{3}$/.test(rawYear)) {
    return Number(rawYear.slice(0, 2) + rawYear.slice(-2));
  }

  return null;
}

function validDateParts(year: number, month: number, day: number): string | null {
  const currentYear = new Date().getUTCFullYear();
  if (year < 1900 || year > currentYear || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return null;
  }

  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseDataNascimento(v: unknown): string | null {
  if (v === null || v === undefined || v === "") return null;

  if (typeof v === "number" && Number.isFinite(v)) {
    const excelEpoch = Date.UTC(1899, 11, 30);
    const d = new Date(excelEpoch + Math.trunc(v) * 86_400_000);
    return validDateParts(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }

  const s = cleanText(v);
  if (!s) return null;

  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4}|\d{5})$/);
  if (m) {
    const year = m[3].length === 2 ? Number(`20${m[3]}`) : normalizeYear(m[3]);
    return year ? validDateParts(year, Number(m[2]), Number(m[1])) : null;
  }

  m = s.match(/^(\d{4}|\d{5})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    const year = normalizeYear(m[1]);
    return year ? validDateParts(year, Number(m[2]), Number(m[3])) : null;
  }

  m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4}|\d{5})$/);
  if (m) {
    const year = normalizeYear(m[3]);
    return year ? validDateParts(year, Number(m[2]), Number(m[1])) : null;
  }

  return null;
}

export function normalizarClienteImportado(
  mappedData: Record<string, unknown>,
): ClienteImportResult {
  const nome = cleanText(mappedData.nome);
  const whatsapp = soDigitos(mappedData.whatsapp) || null;
  const documento = soDigitos(mappedData.documento) || null;
  const emailRaw = cleanText(mappedData.email).toLowerCase();
  const email = emailRaw && emailRaw.includes("@") ? emailRaw : null;
  const data_nascimento = parseDataNascimento(mappedData.data_nascimento);

  const faltando: string[] = [];
  if (!nome) faltando.push("Nome");
  if (!whatsapp) faltando.push("WhatsApp/Telefone");

  if (faltando.length > 0) {
    return { ok: false, erro: `Campos obrigatórios ausentes: ${faltando.join(", ")}` };
  }

  return {
    ok: true,
    data: { nome, documento, email, whatsapp, data_nascimento },
  };
}

export function clienteKey(nome: string, dataNascimento: string | null): string {
  return `${nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()}|${dataNascimento ?? ""}`;
}
