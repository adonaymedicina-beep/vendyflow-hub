/**
 * VENDY360-DOC — Tradução de erros
 * Arquivo: src/lib/erros-pt.ts
 *
 * Traduz mensagens de erro técnicas para PT-BR amigável.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

// Returns auth/Supabase error messages in English (sanitized).

export function traduzirErro(err: unknown): string {
  if (!err) return "Unexpected error. Please try again.";
  const msg =
    typeof err === "string"
      ? err
      : err instanceof Error
        ? err.message
        : (err as { message?: string })?.message || String(err);

  // Sanitize: don't return stacks or internal details
  if (!msg || msg.length > 200) return "Unexpected error. Please try again.";
  return msg;
}
