/**
 * VENDY360-DOC — Verificação de sessão no servidor (SSR guard)
 * Arquivo: src/lib/auth-ssr.functions.ts
 *
 * Server function usada pelo beforeLoad de /app para fazer defesa em
 * profundidade: lê o cookie `sb-access-token` mantido pelo AuthContext e
 * valida o token contra o Supabase Auth. Não substitui as checagens de
 * tenant/MFA/subscription no cliente — apenas garante que o shell autenticado
 * não seja renderizado no SSR sem uma sessão válida.
 */

import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const SESSION_COOKIE_NAME = "sb-access-token";

export const verifyServerSession = createServerFn({ method: "GET" }).handler(async () => {
  const token = getCookie(SESSION_COOKIE_NAME);
  if (!token) return { authenticated: false as const };

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    // Se o servidor não tem credenciais para validar, não bloqueia o SSR —
    // o guard do cliente ainda vai atuar após a hidratação.
    return { authenticated: true as const, unchecked: true as const };
  }

  const supabase = createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return { authenticated: false as const };
  return { authenticated: true as const };
});
