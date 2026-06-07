// Tradução de erros Supabase/Auth para PT-BR — nunca expor mensagem interna ao usuário

const MAP: Record<string, string> = {
  "Invalid login credentials": "E-mail ou senha incorretos.",
  "Email not confirmed": "Confirme seu e-mail antes de entrar.",
  "User already registered": "Este e-mail já está cadastrado.",
  "User not found": "Usuário não encontrado.",
  "Password should be at least 6 characters":
    "A senha deve ter no mínimo 6 caracteres.",
  "Email rate limit exceeded":
    "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
  "duplicate key value violates unique constraint": "Registro já existe.",
  "new row violates row-level security policy":
    "Você não tem permissão para esta ação.",
  "JWT expired": "Sua sessão expirou. Faça login novamente.",
};

export function traduzirErro(err: unknown): string {
  if (!err) return "Erro inesperado. Tente novamente.";
  const msg =
    typeof err === "string"
      ? err
      : err instanceof Error
        ? err.message
        : (err as { message?: string })?.message || String(err);

  for (const key of Object.keys(MAP)) {
    if (msg.toLowerCase().includes(key.toLowerCase())) return MAP[key];
  }
  // Sanitiza: não retorna stack ou detalhe interno
  if (msg.length > 200) return "Erro inesperado. Tente novamente.";
  return msg;
}
