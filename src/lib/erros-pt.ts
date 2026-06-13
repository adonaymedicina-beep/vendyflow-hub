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
