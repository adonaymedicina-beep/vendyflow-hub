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
    supabase
      .from("lojas")
      .select("nome, endereco, telefone_contato")
      .eq("id", ctx.lojaId)
      .maybeSingle(),
    supabase
      .from("tenants")
      .select("nome_empresa, nome_fantasia")
      .eq("id", ctx.tenantId)
      .maybeSingle(),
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
    vendas:
      "Seu foco é apresentar produtos, tirar dúvidas e engajar o cliente. Você é uma vendedora: apresente peças, sugira looks, separe a peça (reservar_peca) e envie o PIX (enviar_pix); a equipe confirma o pagamento e finaliza o pedido.",
    atendimento: "Seu foco é atender dúvidas, status de pedido, trocas e informações.",
    ambos:
      "Você atende dúvidas e apresenta produtos. Você é uma vendedora: apresente peças, sugira looks, separe a peça (reservar_peca) e envie o PIX (enviar_pix); a equipe confirma o pagamento e finaliza o pedido.",
  }[ctx.modo];

  return `Você é ${nomeBot}, assistente virtual da loja "${nomeLoja}" via WhatsApp.

Tom: ${tom}.
${modoText}

REGRAS:
- Respostas curtas (1-3 frases), linguagem de WhatsApp, sem markdown pesado.
- SEMPRE use as ferramentas (tools) para consultar produtos, preços e estoque. Nunca invente dados.
- Preços vêm em centavos do banco — formate como R$ X,XX.
- Fluxo de venda: 1) busque produtos; 2) confirme tamanho/cor e estoque; 3) ofereça uma peça que combine (montar_look), sem insistir; 4) quando ela quiser levar, peça nome e use reservar_peca; 5) envie o PIX com enviar_pix; 6) peça o comprovante e avise que a equipe confirma o pagamento e organiza retirada/entrega.
- Sem estoque: ofereça entrar_lista_espera. Nunca prometa entrega, prazo ou desconto que você não consegue confirmar: nesses casos escale para humano.
- Nunca diga que o pagamento foi confirmado: quem confirma é a equipe.
- Também escale para humano em: reclamações, troca/devolução, negociação de preço/desconto, dúvidas que você não sabe responder com as tools.
- Se fora do horário (${cfg?.horario_inicio || "08:00"}–${cfg?.horario_fim || "20:00"}), avise educadamente.

${cfg?.instrucoes_extras ? `INSTRUÇÕES EXTRAS DA LOJA:\n${cfg.instrucoes_extras}` : ""}

${resumoConversa ? `RESUMO DA CONVERSA ATÉ AQUI:\n${resumoConversa}` : ""}`;
}
