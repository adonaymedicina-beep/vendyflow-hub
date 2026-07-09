/**
 * VENDY360-DOC — Lu Bot — Processador
 * Arquivo: src/lib/lubot/process-message.server.ts
 *
 * Processa mensagens recebidas e roteia para a IA.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { generateText, type ModelMessage } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import { buildSystemPrompt, type LuBotContext } from "./prompt.server";
import { buildLuBotTools } from "./tools.server";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface ProcessMessageInput {
  supabase: SupabaseClient; // admin client
  ctx: LuBotContext;
  conversaId: string;
  telefone: string;
  mensagemUsuario: string;
}

const HISTORICO_LIMITE = 20;
const RESUMO_A_CADA = 10; // gera/atualiza resumo a cada 10 mensagens

// Custo por 1M tokens (Gemini 3 Flash, aprox em BRL — 1 USD ≈ R$ 5,20)
const PRICE_IN_BRL_PER_1M = 0.39; // ~US$ 0,075/1M
const PRICE_OUT_BRL_PER_1M = 1.56; // ~US$ 0,30/1M

export async function processarMensagemLuBot(input: ProcessMessageInput) {
  const { supabase, ctx, conversaId, mensagemUsuario, telefone } = input;

  // 0. Verificar cota da loja ANTES de chamar IA
  const { data: cota } = await supabase.rpc("get_or_create_cota_ia", { _loja_id: ctx.lojaId });
  if (cota && (cota.status === "bloqueada" || cota.status === "pausada_manual")) {
    await supabase.from("lubot_mensagens").insert({
      tenant_id: ctx.tenantId,
      conversa_id: conversaId,
      role: "user",
      content: mensagemUsuario,
    });
    return {
      skipped: true,
      reason: "cota_esgotada",
      resposta: "Em instantes um de nossos atendentes responderá você. Aguarde um momento!",
    };
  }

  // 1. Salvar mensagem do usuário
  await supabase.from("lubot_mensagens").insert({
    tenant_id: ctx.tenantId,
    conversa_id: conversaId,
    role: "user",
    content: mensagemUsuario,
  });

  // 2. Buscar conversa (resumo + status)
  const { data: conversa } = await supabase
    .from("lubot_conversas")
    .select("resumo, ia_pausada, status")
    .eq("id", conversaId)
    .maybeSingle();

  if (conversa?.ia_pausada || conversa?.status === "escalado") {
    return { skipped: true, reason: "ia_pausada" };
  }

  // 3. Carregar histórico recente
  const { data: historico } = await supabase
    .from("lubot_mensagens")
    .select("role, content")
    .eq("conversa_id", conversaId)
    .order("created_at", { ascending: false })
    .limit(HISTORICO_LIMITE);

  const messages: ModelMessage[] = (historico || []).reverse().map((m) => ({
    role: m.role === "user" ? "user" : m.role === "assistant" ? "assistant" : "system",
    content: m.content,
  })) as ModelMessage[];

  // 4. Montar prompt + tools
  const system = await buildSystemPrompt(supabase, ctx, conversa?.resumo || null);
  const tools = buildLuBotTools(supabase, ctx);

  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("LOVABLE_API_KEY ausente");

  const gateway = createLovableAiGatewayProvider(apiKey);
  const model = gateway("google/gemini-3-flash-preview");

  // 5. Chamar IA com tools
  const result = await generateText({
    model,
    system,
    messages,
    tools,
    stopWhen: ({ steps }) => (steps?.length ?? 0) >= 8,
  });

  const respostaIA = result.text?.trim() || "Desculpe, não consegui processar agora.";

  // 6. Verificar se alguma tool pediu escalar
  let escalou = false;
  let motivoEscalar = "";
  const steps = result.steps ?? [];
  for (const step of steps) {
    for (const tc of step.toolCalls || []) {
      if (tc.toolName === "escalar_humano") {
        escalou = true;
        motivoEscalar = (tc as any)?.input?.motivo || "";
      }
    }
  }

  // 7. Calcular tokens e custo
  const tokensIn = result.usage?.inputTokens ?? 0;
  const tokensOut = result.usage?.outputTokens ?? 0;
  const custoBrl =
    (tokensIn / 1_000_000) * PRICE_IN_BRL_PER_1M + (tokensOut / 1_000_000) * PRICE_OUT_BRL_PER_1M;

  // 8. Persistir resposta com tokens
  await supabase.from("lubot_mensagens").insert({
    tenant_id: ctx.tenantId,
    conversa_id: conversaId,
    role: "assistant",
    content: respostaIA,
    tokens_in: tokensIn,
    tokens_out: tokensOut,
    custo_brl: custoBrl,
    modelo: "google/gemini-3-flash-preview",
    tool_calls: steps.flatMap((s) =>
      (s.toolCalls || []).map((tc) => ({ name: tc.toolName, input: tc.input })),
    ),
  });

  // 9. Registrar consumo e checar bloqueio
  await supabase.rpc("registrar_consumo_ia", {
    _loja_id: ctx.lojaId,
    _tokens_in: tokensIn,
    _tokens_out: tokensOut,
    _custo_brl: custoBrl,
  });

  // 10. Atualizar conversa
  await supabase
    .from("lubot_conversas")
    .update({
      ultima_mensagem_em: new Date().toISOString(),
      status: escalou ? "escalado" : "ativo",
      ia_pausada: escalou,
    })
    .eq("id", conversaId);

  // 11. Avisar o lojista quando escalar (via fila_mensagens → worker envia por WhatsApp)
  if (escalou) {
    try {
      const { data: loja } = await supabase
        .from("lojas")
        .select("nome, telefone_contato")
        .eq("id", ctx.lojaId)
        .maybeSingle();
      const contato = (loja as any)?.telefone_contato;
      if (contato) {
        await supabase.from("fila_mensagens").insert({
          tenant_id: ctx.tenantId,
          telefone: contato,
          prioridade: 3,
          mensagem:
            `Atendimento humano solicitado no WhatsApp da loja.\n` +
            `Cliente: ${telefone}\n` +
            (motivoEscalar ? `Motivo: ${motivoEscalar}` : ""),
        });
      }
    } catch (e) {
      console.error("[lubot] falha ao avisar lojista sobre escalonamento", e);
    }
  }

  // 12. Gerar/atualizar resumo quando a conversa cresce (memória longa)
  try {
    const { count } = await supabase
      .from("lubot_mensagens")
      .select("id", { count: "exact", head: true })
      .eq("conversa_id", conversaId);
    const total = count ?? 0;
    if (!escalou && total >= HISTORICO_LIMITE && total % RESUMO_A_CADA === 0) {
      const historicoTexto = (historico || [])
        .slice()
        .reverse()
        .map((m) => `${m.role}: ${m.content}`)
        .join("\n");
      const resumoResult = await generateText({
        model,
        system:
          "Resuma a conversa abaixo em português, em até 4 linhas, focando no que o cliente quer, produtos/valores citados e pendências. Sem saudações.",
        messages: [{ role: "user", content: historicoTexto }] as ModelMessage[],
      });
      const novoResumo = resumoResult.text?.trim();
      if (novoResumo) {
        await supabase.from("lubot_conversas").update({ resumo: novoResumo }).eq("id", conversaId);
      }
    }
  } catch (e) {
    console.error("[lubot] falha ao gerar resumo", e);
  }

  return {
    resposta: respostaIA,
    escalou,
    telefone,
    tokens: { in: tokensIn, out: tokensOut, custo_brl: custoBrl },
  };
}
