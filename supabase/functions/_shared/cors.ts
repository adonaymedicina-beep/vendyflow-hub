// Helper CORS compartilhado para Edge Functions chamadas pelo front-end
// autenticado. Ao contrário de "Allow-Origin: *", devolve APENAS o Origin
// que estiver na allowlist. Requisições server-to-server (sem header Origin)
// continuam funcionando — CORS só é enforcado pelo navegador.
//
// Configuração: env var opcional `ALLOWED_ORIGINS` (CSV) estende a lista
// padrão. Preview URLs *.lovable.app são aceitas automaticamente.

const DEFAULT_ORIGINS = [
  "https://vendy360.com.br",
  "https://www.vendy360.com.br",
  "https://vendyflow-hub.vercel.app",
  "https://vendyflow-hub.lovable.app",
  "http://localhost:8080",
  "http://localhost:5173",
  "http://localhost:3000",
];

const LOVABLE_HOST = /^https:\/\/[a-z0-9-]+\.lovable\.app$/i;

function loadAllowed(): Set<string> {
  const extra = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_ORIGINS, ...extra]);
}

/**
 * Constrói os headers CORS para uma requisição. Se o Origin estiver na
 * allowlist, ele é devolvido; caso contrário devolve "null" (bloqueia no
 * navegador). Chamadas server-to-server sem Origin ignoram CORS.
 */
export function buildCors(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowed = loadAllowed();
  const isAllowed = origin && (allowed.has(origin) || LOVABLE_HOST.test(origin));
  return {
    "Access-Control-Allow-Origin": isAllowed ? origin : "null",
    Vary: "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  };
}
