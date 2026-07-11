/**
 * VENDY360-DOC — Enum canônico de papéis
 * Arquivo: src/lib/roles.ts
 *
 * Fonte da verdade dos papéis de tenant_members. Deve refletir EXATAMENTE
 * o CHECK constraint do banco (migration 20260607110646, linha 59):
 *
 *   tenant_members.role CHECK (role IN ('admin','gerente','vendedor','caixa'))
 *
 * Qualquer alteração aqui exige migration correspondente no CHECK — e vice-versa.
 * Nunca comparar role contra strings fora deste enum (owner, manager, dono,
 * financeiro, cashier, seller etc. são dead code garantido).
 */

export const ROLES = ["admin", "gerente", "vendedor", "caixa"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}
