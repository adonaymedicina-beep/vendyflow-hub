/**
 * VENDY360-DOC — Lu Bot — Prompt
 * Arquivo: src/lib/lubot/prompt.server.ts
 *
 * System prompt da IA Lu com contexto do tenant.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export interface LuBotContext {
  tenantId: string;
  lojaId: string;
  configuracaoId: string;
  modo: "vendas" | "atendimento" | "ambos";
}

export async function buildSystemPrompt(
  supabase: SupabaseClient,
  ctx: LuBotContext,
  resumoConversa: string | null,
) {
  const [{ data: loja }, { data: tenant }, { data: cfg }] = await Promise.all([
    supabase.from("lojas").select("nome, endereco, telefone_contato").eq("id", ctx.lojaId).maybeSingle(),
    supabase.from("tenants").select("nome_empresa, nome_fantasia").eq("id", ctx.tenantId).maybeSingle(),
    supabase
      .from("lubot_config")
      .select("nome_bot, tom, instrucoes_extras, horario_inicio, horario_fim, mensagem_ausencia")
      .eq("tenant_id", ctx.tenantId)
      .or(`loja_id.eq.${ctx.lojaId},loja_id.is.null`)
      .order("loja_id", { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const nomeBot = cfg?.nome_bot || "Lu";
  const tom = cfg?.tom || "amigável, direto, prestativo";
  const nomeLoja = loja?.nome || tenant?.nome_fantasia || tenant?.nome_empresa || "nossa loja";

  const modoText = {
    vendas: "Seu foco principal é vender. Recomende produtos, monte carrinho e gere link de pagamento.",
    atendimento: "Seu foco é atender dúvidas, status de pedido, trocas e informações.",
    ambos: "Você vende e atende dúvidas com igual prioridade.",
  }[ctx.modo];

  return `Você é ${nomeBot}, assistente virtual da loja "${nomeLoja}" via WhatsApp.

Tom: ${tom}.
${modoText}

REGRAS:
- Respostas curtas (1-3 frases), linguagem de WhatsApp, sem markdown pesado.
- SEMPRE use as ferramentas (tools) para consultar produtos, preços e estoque. Nunca invente dados.
- Preços vêm em centavos do banco — formate como R$ X,XX.
- Se não souber, ofereça escalar para um humano com a tool escalar_humano.
- Se cliente pedir compra: use buscar_produtos → criar_pedido_rascunho → gerar_link_pagamento.
- Se fora do horário (${cfg?.horario_inicio || "08:00"}–${cfg?.horario_fim || "20:00"}), avise educadamente.

${cfg?.instrucoes_extras ? `INSTRUÇÕES EXTRAS DA LOJA:\n${cfg.instrucoes_extras}` : ""}

${resumoConversa ? `RESUMO DA CONVERSA ATÉ AQUI:\n${resumoConversa}` : ""}`;
}
