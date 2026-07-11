/**
 * VENDY360-DOC — Sincronização de sessão (httpOnly)
 * Arquivo: src/routes/api/session.ts
 *
 * POST   /api/session  → grava o access_token do Supabase em cookie httpOnly
 *                       (Secure, SameSite=Strict). Usado pelo SSR guard
 *                       (verifyServerSession) e blindado contra XSS.
 * DELETE /api/session  → apaga o cookie no sign-out.
 *
 * A validação do token é feita no SSR guard chamando supabase.auth.getUser(token).
 * Aqui só ecoamos o valor recebido do próprio Supabase JS (já validado no cliente).
 */

import { createFileRoute } from "@tanstack/react-router";
import { setCookie, deleteCookie } from "@tanstack/react-start/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth-ssr.functions";

const MAX_AGE_FALLBACK = 60 * 60; // 1h — Supabase renova antes disso.

function writeSessionCookie(token: string, maxAgeSeconds: number) {
  setCookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: Math.max(0, Math.floor(maxAgeSeconds)),
  });
}

function clearSessionCookie() {
  deleteCookie(SESSION_COOKIE_NAME, { path: "/" });
}

export const Route = createFileRoute("/api/session")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }

        const payload = body as { access_token?: unknown; expires_at?: unknown } | null;
        const token = typeof payload?.access_token === "string" ? payload.access_token : null;
        if (!token) {
          return new Response("Missing access_token", { status: 400 });
        }

        // access_token é um JWT — no mínimo três segmentos separados por ponto.
        // Não validamos assinatura aqui; o SSR guard revalida contra o Supabase.
        if (token.split(".").length !== 3 || token.length > 4096) {
          return new Response("Malformed token", { status: 400 });
        }

        const expiresAtSec = typeof payload?.expires_at === "number" ? payload.expires_at : 0;
        const maxAge = expiresAtSec > 0
          ? expiresAtSec - Math.floor(Date.now() / 1000)
          : MAX_AGE_FALLBACK;

        writeSessionCookie(token, maxAge);
        return new Response(null, { status: 204 });
      },
      DELETE: async () => {
        clearSessionCookie();
        return new Response(null, { status: 204 });
      },
    },
  },
});
