/**
 * Helpers de autorização para Edge Functions administrativas.
 *  - requireInternalSecret(): gate para funções internas/cron (grupo A).
 *  - getAuthUser(): resolve o usuário do JWT do requisitante (grupo B).
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const JSON_HEADERS = { "Content-Type": "application/json" };

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const A = enc.encode(a);
  const B = enc.encode(b);
  if (A.byteLength !== B.byteLength) return false;
  let diff = 0;
  for (let i = 0; i < A.byteLength; i++) diff |= A[i] ^ B[i];
  return diff === 0;
}

/**
 * Gate para funções internas/cron. Retorna Response com erro se falhar,
 * ou null quando autorizado.
 */
export function requireInternalSecret(
  req: Request,
  extraHeaders: Record<string, string> = {},
): Response | null {
  const expected = Deno.env.get("INTERNAL_CRON_SECRET");
  if (!expected) {
    return new Response(
      JSON.stringify({ error: "INTERNAL_CRON_SECRET não configurado no ambiente" }),
      { status: 500, headers: { ...extraHeaders, ...JSON_HEADERS } },
    );
  }
  const provided = req.headers.get("x-internal-secret") ?? "";
  if (!provided || !timingSafeEqualStr(provided, expected)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...extraHeaders, ...JSON_HEADERS },
    });
  }
  return null;
}

/**
 * Resolve o usuário autenticado a partir do header Authorization
 * usando um cliente com a ANON key (nunca service_role).
 */
export async function getAuthUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!url || !anon) return null;
  const client = createClient(url, anon, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
  } = await client.auth.getUser();
  return user ?? null;
}

/**
 * Retorna true se o usuário é owner/admin do tenant, OU platform_admin.
 * O `admin` deve ser um cliente service_role.
 */
export async function isTenantAdminOrPlatform(
  admin: any,
  userId: string,
  tenantId: string,
): Promise<boolean> {
  if (!tenantId) return false;
  const { data: member } = await admin
    .from("tenant_members")
    .select("role")
    .eq("tenant_id", tenantId)
    .eq("user_id", userId)
    .maybeSingle();
  if (member && (member.role === "owner" || member.role === "admin")) return true;

  const { data: pAdmin } = await admin
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  return !!pAdmin;
}
