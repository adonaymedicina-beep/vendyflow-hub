/**
 * Cobrança da plataforma
 * Arquivo: src/lib/billing-config.ts
 *
 * O Stripe foi removido e ainda não há outro gateway ligado. Enquanto
 * VITE_BILLING_ENFORCED não for "true", o sistema NÃO bloqueia o acesso
 * por fim de trial/assinatura e não mostra o aviso de trial.
 *
 * Quando um novo gateway de pagamento for integrado, defina
 * VITE_BILLING_ENFORCED=true para voltar a exigir assinatura ativa.
 */
export const BILLING_ENFORCED = import.meta.env.VITE_BILLING_ENFORCED === "true";
