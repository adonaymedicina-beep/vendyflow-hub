/**
 * VENDY360-DOC — reportError (client wrapper)
 * Arquivo: src/lib/report-error.ts
 *
 * Wrapper client-side que:
 *  1) faz console.error(...) preservando stack traces no DevTools;
 *  2) grava a falha em public.app_errors via server function (supabaseAdmin),
 *     porque a policy de INSERT é restrita a service_role.
 *
 * Uso APENAS em caminhos críticos (PDV, cancelamento de venda, NFC-e,
 * webhook de pagamento). Para o resto, mantenha console.error normal.
 *
 * A tabela app_errors tem as colunas: context, message, stack, tenant_id,
 * user_id, url. NÃO existe coluna "extra" — dados adicionais entram no
 * final da mensagem serializada.
 */

import { reportError as reportErrorFn } from "@/lib/report-error.functions";

export async function reportError(
  contexto: string,
  err: unknown,
  extra?: Record<string, unknown>,
): Promise<void> {
  // 1) Nunca escondemos o erro do DevTools — devs precisam ver na hora.
  // eslint-disable-next-line no-console
  console.error(`[${contexto}]`, err, extra ?? "");

  // 2) Envia pra app_errors sem bloquear o fluxo principal.
  try {
    const tenant_id =
      typeof extra?.tenant_id === "string" ? (extra.tenant_id as string) : null;
    const url =
      typeof window !== "undefined" ? window.location?.href ?? null : null;

    // Serializamos "extra" (fora tenant_id) dentro da mensagem, já que
    // app_errors não tem coluna dedicada pra payload arbitrário.
    let message: string | undefined;
    if (extra) {
      const { tenant_id: _drop, ...rest } = extra;
      if (Object.keys(rest).length > 0) {
        const base =
          err instanceof Error ? err.message : typeof err === "string" ? err : "";
        try {
          message = `${base} | extra=${JSON.stringify(rest)}`;
        } catch {
          message = base || undefined;
        }
      }
    }

    await reportErrorFn({
      data: { context: contexto, error: err, tenant_id, url, message },
    });
  } catch {
    // Nunca deixe o report de erro derrubar o fluxo principal.
  }
}
