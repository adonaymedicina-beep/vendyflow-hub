/**
 * Clientes Supabase para os testes de integração.
 *  - `admin`: service_role, usado pela fixture para bootstrap (auth admin,
 *    inserções ignorando RLS).
 *  - `makeUserClient(session)`: anon com JWT do usuário, usado para invocar
 *    a RPC exatamente como o app faz (respeitando RLS e `auth.uid()`).
 */
import { createClient, type SupabaseClient, type Session } from "@supabase/supabase-js";

const URL = process.env.TEST_SUPABASE_URL;
const ANON = process.env.TEST_SUPABASE_ANON_KEY;
const SERVICE = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY;

if (!URL || !ANON || !SERVICE) {
  throw new Error(
    "Envs TEST_SUPABASE_URL / TEST_SUPABASE_ANON_KEY / TEST_SUPABASE_SERVICE_ROLE_KEY não estão setadas. " +
      "Rode via `bun run test:integration` (o script exporta a partir de `supabase status`).",
  );
}

export const admin: SupabaseClient = createClient(URL, SERVICE, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export function makeUserClient(session: Session): SupabaseClient {
  const c = createClient(URL!, ANON!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${session.access_token}` } },
  });
  // Também seta a sessão para que auth.getUser() interno funcione.
  void c.auth.setSession(session);
  return c;
}
