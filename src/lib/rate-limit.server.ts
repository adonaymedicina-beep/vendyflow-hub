/**
 * VENDY360-DOC — Rate limit server-side (fail-closed)
 * Arquivo: src/lib/rate-limit.server.ts
 *
 * Helpers server-only para gate de endpoints públicos (signup/login).
 * Usa a tabela public.public_rate_limits chaveada por (ip, action) — para
 * chavear por IP+email usamos actions no formato "signup:email:<email>" e
 * "signup:ip".
 *
 * Regra: FAIL CLOSED. Qualquer erro (DB fora, migração, RLS) bloqueia a ação.
 */

export function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  return "0.0.0.0";
}

type CheckArgs = {
  ip: string;
  action: string;
  maxAttempts: number;
  windowMinutes: number;
};

/**
 * Incrementa contador (ip, action) e retorna true se ainda dentro do limite.
 * Fail-closed: em qualquer erro retorna false.
 */
export async function bumpAndCheck({
  ip,
  action,
  maxAttempts,
  windowMinutes,
}: CheckArgs): Promise<boolean> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cutoff = new Date(Date.now() - windowMinutes * 60_000).toISOString();

    // Remove janelas antigas dessa chave
    await supabaseAdmin
      .from("public_rate_limits")
      .delete()
      .eq("ip", ip)
      .eq("action", action)
      .lt("window_start", cutoff);

    // Lê contador atual dentro da janela
    const { data: existing, error: selErr } = await supabaseAdmin
      .from("public_rate_limits")
      .select("id, attempts, window_start")
      .eq("ip", ip)
      .eq("action", action)
      .maybeSingle();
    if (selErr) {
      console.error("[rate-limit] select failed", selErr);
      return false;
    }

    if (!existing) {
      const { error: insErr } = await supabaseAdmin
        .from("public_rate_limits")
        .insert({ ip, action, attempts: 1, window_start: new Date().toISOString() });
      if (insErr) {
        console.error("[rate-limit] insert failed", insErr);
        return false;
      }
      return 1 <= maxAttempts;
    }

    const nextAttempts = (existing.attempts ?? 0) + 1;
    const { error: updErr } = await supabaseAdmin
      .from("public_rate_limits")
      .update({ attempts: nextAttempts })
      .eq("id", existing.id);
    if (updErr) {
      console.error("[rate-limit] update failed", updErr);
      return false;
    }
    return nextAttempts <= maxAttempts;
  } catch (err) {
    console.error("[rate-limit] unexpected failure", err);
    return false;
  }
}

/**
 * Conta falhas de login recentes para (ip, email). Fail-closed em erro.
 */
export async function countLoginFailures(
  ip: string,
  email: string,
  windowMinutes: number,
): Promise<number | null> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cutoff = new Date(Date.now() - windowMinutes * 60_000).toISOString();
    const { count, error } = await supabaseAdmin
      .from("login_failures")
      .select("id", { count: "exact", head: true })
      .eq("email", email.toLowerCase())
      .eq("ip", ip)
      .gte("created_at", cutoff);
    if (error) {
      console.error("[login_failures] count failed", error);
      return null;
    }
    return count ?? 0;
  } catch (err) {
    console.error("[login_failures] unexpected failure", err);
    return null;
  }
}

export async function logLoginFailure(
  ip: string,
  email: string,
  userAgent: string | null,
  reason: string,
): Promise<void> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("login_failures").insert({
      ip,
      email: email.toLowerCase(),
      user_agent: userAgent,
      reason,
    });
  } catch (err) {
    console.error("[login_failures] insert failed", err);
  }
}
