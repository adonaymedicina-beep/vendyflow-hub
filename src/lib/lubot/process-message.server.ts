import { generateText, stepCountIs, type ModelMessage } from "ai";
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

export async function processarMensagemLuBot(input: ProcessMessageInput) {
  const { supabase, ctx, conversaId, mensagemUsuario, telefone } = input;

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

  const messages: ModelMessage[] = (historico || [])
    .reverse()
    .map((m) => ({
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
    stopWhen: stepCountIs(50),
  });

  const respostaIA = result.text?.trim() || "Desculpe, não consegui processar agora.";

  // 6. Verificar se alguma tool pediu escalar
  let escalou = false;
  for (const step of result.steps) {
    for (const tc of step.toolCalls || []) {
      if (tc.toolName === "escalar_humano") escalou = true;
    }
  }

  // 7. Persistir resposta
  await supabase.from("lubot_mensagens").insert({
    tenant_id: ctx.tenantId,
    conversa_id: conversaId,
    role: "assistant",
    content: respostaIA,
    tool_calls: result.steps.flatMap((s) =>
      (s.toolCalls || []).map((tc) => ({ name: tc.toolName, input: tc.input }))
    ),
  });

  // 8. Atualizar conversa
  await supabase
    .from("lubot_conversas")
    .update({
      ultima_mensagem_em: new Date().toISOString(),
      status: escalou ? "escalado" : "ativo",
      ia_pausada: escalou,
    })
    .eq("id", conversaId);

  return {
    resposta: respostaIA,
    escalou,
    telefone,
  };
}
