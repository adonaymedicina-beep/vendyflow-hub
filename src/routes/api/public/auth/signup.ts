/**
 * VENDY360-DOC — Signup gate (server-side rate limit)
 * Arquivo: src/routes/api/public/auth/signup.ts
 *
 * Proxy server-side de supabase.auth.signUp com rate limit fail-closed
 * chaveado por IP + email. O cliente NUNCA deve chamar
 * supabase.auth.signUp direto — o gate público é este endpoint.
 */

import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { bumpAndCheck, getClientIp } from "@/lib/rate-limit.server";

const bodySchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(6).max(200),
  options: z
    .object({
      emailRedirectTo: z.string().url().optional(),
      data: z.record(z.string(), z.any()).optional(),
    })
    .optional(),
});

const MAX_PER_EMAIL_IP = 5; // por hora
const MAX_PER_IP = 20; // por hora
const WINDOW_MIN = 60;

export const Route = createFileRoute("/api/public/auth/signup")({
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
        const { email, password, options } = parsed.data;
        const normalizedEmail = email.toLowerCase();
        const ip = getClientIp(request);

        // 1) Rate limit por IP+email (fail-closed)
        const okEmailIp = await bumpAndCheck({
          ip,
          action: `signup:email:${normalizedEmail}`,
          maxAttempts: MAX_PER_EMAIL_IP,
          windowMinutes: WINDOW_MIN,
        });
        if (!okEmailIp) {
          return Response.json(
            { error: "Muitas tentativas de cadastro. Aguarde uma hora." },
            { status: 429 },
          );
        }

        // 2) Rate limit absoluto por IP (fail-closed)
        const okIp = await bumpAndCheck({
          ip,
          action: "signup:ip",
          maxAttempts: MAX_PER_IP,
          windowMinutes: WINDOW_MIN,
        });
        if (!okIp) {
          return Response.json(
            { error: "Muitas tentativas de cadastro deste dispositivo. Aguarde uma hora." },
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

        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options,
        });
        if (error) {
          return Response.json({ error: error.message }, { status: 400 });
        }
        // E-mail que já tem conta: o Supabase devolve um usuário "de mentira" (sem identidades)
        // e não cria nada. Avisar com clareza em vez de fingir que o cadastro deu certo.
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          return Response.json(
            {
              error:
                "Este e-mail já tem cadastro. Entre com a sua senha ou use outro e-mail para criar uma nova loja.",
              code: "email_ja_cadastrado",
            },
            { status: 409 },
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
