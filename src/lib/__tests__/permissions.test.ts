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
import { routeTree } from "@/routeTree.gen";
import { APP_FREE_PATHS, resourceForPath } from "@/lib/permissions";

type AnyRoute = {
  fullPath?: string;
  children?: Record<string, AnyRoute> | AnyRoute[];
};

function collectFullPaths(node: AnyRoute, acc: Set<string> = new Set()): Set<string> {
  if (typeof node.fullPath === "string") acc.add(node.fullPath);
  const children = node.children;
  if (children) {
    const list = Array.isArray(children) ? children : Object.values(children);
    for (const child of list) collectFullPaths(child as AnyRoute, acc);
  }
  return acc;
}

// Substitui segmentos dinâmicos ($id, $token, $tenantSlug) por um valor concreto
// para casar contra as regras de resourceForPath (que trabalham com pathnames reais).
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
