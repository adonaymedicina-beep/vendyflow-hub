/**
 * VENDY360-DOC — Guard compartilhado para hooks de cron
 * Arquivo: src/lib/cron-auth.server.ts
 *
 * Valida `Authorization: Bearer <CRON_SECRET>` em tempo constante
 * (timing-safe) para todos os endpoints em /api/public/hooks/*.
 */

import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Retorna null quando o segredo confere. Caso contrário, retorna uma Response
 * pronta para ser devolvida pelo handler (401 ou 500).
 */
export function requireCronSecret(request: Request): Response | null {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    return Response.json(
      { error: "CRON_SECRET não configurado" },
      { status: 500 },
    );
  }
  const header = request.headers.get("Authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
