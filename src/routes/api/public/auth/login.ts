/**
 * VENDY360-DOC — Login gate (server-side rate limit)
 * Arquivo: src/routes/api/public/auth/login.ts
 *
 * Proxy server-side de supabase.auth.signInWithPassword com rate limit
 * fail-closed chaveado por IP + email. Falhas são registradas em
 * public.login_failures.
 */

import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { countLoginFailures, getClientIp, logLoginFailure } from "@/lib/rate-limit.server";

const bodySchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(200),
});

const MAX_FAILURES = 5;
const WINDOW_MIN = 15;

export const Route = createFileRoute("/api/public/auth/login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        const parsed = bodySchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json({ error: "Payload inválido" }, { status: 400 });
        }
        const { email, password } = parsed.data;
        const normalizedEmail = email.toLowerCase();
        const ip = getClientIp(request);
        const ua = request.headers.get("user-agent");

        // Fail-closed: se não conseguimos contar falhas, bloqueia.
        const failCount = await countLoginFailures(ip, normalizedEmail, WINDOW_MIN);
        if (failCount === null) {
          return Response.json(
            { error: "Serviço temporariamente indisponível. Tente novamente em instantes." },
            { status: 503 },
          );
        }
        if (failCount >= MAX_FAILURES) {
          return Response.json(
            { error: "Muitas tentativas de login. Aguarde 15 minutos e tente novamente." },
            { status: 429 },
          );
        }

        const url = process.env.SUPABASE_URL;
        const key = process.env.SUPABASE_PUBLISHABLE_KEY;
        if (!url || !key) {
          return Response.json({ error: "Servidor indisponível" }, { status: 503 });
        }
        const supabase = createClient(url, key, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
        });

        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error || !data.session) {
          await logLoginFailure(ip, normalizedEmail, ua, error?.message ?? "no_session");
          return Response.json(
            { error: error?.message ?? "Credenciais inválidas" },
            { status: 401 },
          );
        }
        return Response.json({
          user: data.user,
          session: data.session,
        });
      },
    },
  },
});
