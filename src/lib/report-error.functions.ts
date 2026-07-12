/**
 * VENDY360-DOC — Helper reportError
 * Arquivo: src/lib/report-error.functions.ts
 *
 * Server function que registra falhas de fluxos secundários (não bloqueantes)
 * na tabela public.app_errors. A policy de INSERT é restrita a service_role,
 * por isso a gravação acontece do lado do servidor com o supabaseAdmin.
 *
 * Uso típico (não bloqueia venda / operação principal):
 *
 *   try { ... } catch (e) {
 *     console.warn('...', e);
 *     void reportError({ data: { context: 'pos.cupom.incremento', error: e } });
 *   }
 */

import { createServerFn } from "@tanstack/react-start";

type ReportErrorInput = {
  context: string;
  // Aceita Error, string ou objeto — serializamos aqui pra manter o call site simples.
  error?: unknown;
  message?: string;
  tenant_id?: string | null;
  user_id?: string | null;
  url?: string | null;
};

function toMessage(input: ReportErrorInput): string {
  if (input.message) return String(input.message).slice(0, 2000);
  const e = input.error as any;
  const msg =
    e?.message ?? e?.hint ?? e?.details ?? (typeof e === "string" ? e : JSON.stringify(e ?? {}));
  return String(msg || "unknown error").slice(0, 2000);
}

function toStack(error: unknown): string | null {
  const e = error as any;
  if (e?.stack) return String(e.stack).slice(0, 8000);
  return null;
}

export const reportError = createServerFn({ method: "POST" })
  .inputValidator((data: ReportErrorInput) => {
    if (!data || typeof data.context !== "string" || !data.context.trim()) {
      throw new Error("context is required");
    }
    return data;
  })
  .handler(async ({ data }) => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.from("app_errors").insert({
        context: data.context.slice(0, 200),
        message: toMessage(data),
        stack: toStack(data.error),
        tenant_id: data.tenant_id ?? null,
        user_id: data.user_id ?? null,
        url: data.url ?? null,
      });
      if (error) {
        // Falha do próprio reporter: não relança, só loga no servidor.
        console.error("[reportError] insert falhou:", error.message);
        return { ok: false };
      }
      return { ok: true };
    } catch (e) {
      console.error("[reportError] exceção:", (e as Error)?.message);
      return { ok: false };
    }
  });
