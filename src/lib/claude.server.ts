/**
 * Claude (Anthropic) — provedor de IA do Lu Bot
 * Arquivo: src/lib/claude.server.ts
 *
 * Substitui o antigo gateway de IA da Lovable. Usa a API da Anthropic
 * diretamente, com chave própria (ANTHROPIC_API_KEY).
 *
 * Modelos (podem ser trocados por variável de ambiente, sem mexer no código):
 *  - LUBOT_MODEL_CLIENTE   → atendimento ao cliente final no WhatsApp
 *                            (padrão: claude-haiku-5-5, rápido e barato)
 *  - LUBOT_MODEL_ASSISTENTE → assistente interno do lojista, que lança
 *                            despesas/receitas e consulta caixa
 *                            (padrão: claude-sonnet-5-5, mais cuidadoso)
 */

import { createAnthropic } from "@ai-sdk/anthropic";

export function getModeloCliente(): string {
  return process.env.LUBOT_MODEL_CLIENTE || "claude-haiku-5-5";
}

export function getModeloAssistente(): string {
  return process.env.LUBOT_MODEL_ASSISTENTE || "claude-sonnet-5-5";
}

export function hasClaudeKey(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

/** Retorna o modelo pronto para uso com `generateText` do AI SDK. */
export function getClaudeModel(modelId: string) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY ausente");
  return createAnthropic({ apiKey })(modelId);
}

// Preço em US$ por 1 milhão de tokens (entrada / saída), tabela oficial da Anthropic.
// Confira em https://platform.claude.com/docs/en/about-claude/pricing se mudar de modelo.
const PRECOS_USD: Record<string, { in: number; out: number }> = {
  "claude-haiku-5-5": { in: 0.1, out: 0.5 }, // até 100 mil tokens de prompt
  "claude-sonnet-5-5": { in: 2, out: 10 },
  "claude-opus-5-5": { in: 4, out: 20 },
};
const PRECO_PADRAO_USD = { in: 2, out: 10 }; // modelo desconhecido: assume o Sonnet (conservador)

function cotacaoDolar(): number {
  const v = Number(process.env.USD_BRL);
  return Number.isFinite(v) && v > 0 ? v : 5.2;
}

/** Custo estimado em R$ de uma chamada, a partir dos tokens reportados pela API. */
export function calcularCustoBrl(modelId: string, tokensIn: number, tokensOut: number): number {
  const p = PRECOS_USD[modelId] ?? PRECO_PADRAO_USD;
  const usd = (tokensIn / 1_000_000) * p.in + (tokensOut / 1_000_000) * p.out;
  return usd * cotacaoDolar();
}
