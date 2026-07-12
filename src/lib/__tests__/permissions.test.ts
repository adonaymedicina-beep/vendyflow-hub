/**
 * VENDY360-DOC — Teste anti-regressão de gates de rota
 *
 * Garante que toda rota /app/* declarada em routeTree.gen.ts é ou:
 *  - mapeada a um Resource em resourceForPath(), OU
 *  - explicitamente listada em APP_FREE_PATHS.
 *
 * Se alguém criar uma rota nova sob /app/ sem gate, este teste falha.
 */

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { APP_FREE_PATHS, resourceForPath } from "@/lib/permissions";

// Extrai todos os fullPath declarados em routeTree.gen.ts. Parsear o arquivo
// gerado é mais confiável que caminhar pelo objeto em runtime (a shape muda
// entre versões do TanStack Router).
function collectAppFullPaths(): string[] {
  const file = resolve(__dirname, "../../routeTree.gen.ts");
  const src = readFileSync(file, "utf8");
  const re = /fullPath:\s*'([^']+)'/g;
  const seen = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    const p = m[1];
    if (p === "/app" || p.startsWith("/app/")) seen.add(p);
  }
  return Array.from(seen);
}

// Substitui segmentos dinâmicos ($id, $token, $tenantSlug) por um valor concreto.
function concretize(fullPath: string): string {
  return fullPath.replace(/\$[a-zA-Z]+/g, "x");
}

describe("resourceForPath — cobertura de rotas /app/*", () => {
  const allPaths = Array.from(collectFullPaths(routeTree as unknown as AnyRoute));
  const appPaths = allPaths
    .filter((p) => p === "/app" || p.startsWith("/app/"))
    .map(concretize);

  it("encontrou rotas /app/* no routeTree", () => {
    expect(appPaths.length).toBeGreaterThan(0);
  });

  it.each(appPaths)("rota %s tem gate (resource ou allowlist)", (path) => {
    const normalized = path.replace(/\/+$/, "") || "/app";
    const inAllowlist = APP_FREE_PATHS.has(normalized);
    const resource = resourceForPath(path);
    const covered = inAllowlist || resource !== null;
    expect(
      covered,
      `Rota "${path}" não está mapeada em resourceForPath() nem em APP_FREE_PATHS. ` +
        `Adicione um Resource em src/lib/permissions.ts ou (se realmente for livre) inclua em APP_FREE_PATHS.`,
    ).toBe(true);
  });
});
