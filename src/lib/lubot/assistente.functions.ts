/**
 * VENDY360-DOC — Lu Bot — Assistente (RPC)
 * Arquivo: src/lib/lubot/assistente.functions.ts
 *
 * Server functions de conversação da IA Lu.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { generateText, type ModelMessage } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import { buildLuBotOperacionalTools } from "./tools-operacional.server";

const MessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

const InputSchema = z.object({
  messages: z.array(MessageSchema).min(1).max(40),
  loja_id: z.string().uuid().nullable().optional(),
});

const SYSTEM = `Você é a Lu, assistente operacional da Vendy360 dentro do sistema (não é WhatsApp).
Ajuda o lojista a executar tarefas administrativas via conversa:
- Lançar despesas e receitas no financeiro
- Consultar vendas do dia, saldo do caixa, contas pendentes, resumo financeiro do mês

REGRAS:
- Use SEMPRE as ferramentas (tools) para qualquer ação ou consulta. Nunca invente números.
- Antes de lançar despesa/receita, repita o que entendeu (valor, descrição, categoria) e confirme com o usuário em UMA frase curta. Se ele já confirmou, execute imediatamente.
- Categorias comuns de despesa: aluguel, energia, agua, internet, fornecedor, marketing, salario, manutencao, impostos, outros.
- Se faltar dado essencial (valor ou descrição), pergunte de forma objetiva.
- Respostas curtas, em português, tom amigável e direto. Use formatação Markdown leve (negrito, listas) quando ajudar.
- Valores no banco estão em centavos — formate sempre como R$ X,XX nas respostas.
- Se o usuário não tiver permissão para uma ação financeira, explique com educação que apenas administradores e gerentes acessam o financeiro.`;

export const assistenteChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => InputSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;

    // Descobrir tenant do usuário
    const { data: membro } = await supabase
      .from("tenant_members")
      .select("tenant_id, role")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();
    if (!membro?.tenant_id) {
      return { error: "Tenant não encontrado para o usuário." };
    }
    const isAdmin = membro.role === "admin" || membro.role === "gerente";

    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) return { error: "IA não configurada (LOVABLE_API_KEY ausente)." };

    // Resolver loja: se não veio do cliente (usuário está em "Consolidado"),
    // usar a loja principal do tenant para que os lançamentos apareçam no financeiro
    // (que filtra por loja_id).
    let lojaId: string | null = data.loja_id ?? null;
    if (!lojaId) {
      const { data: principal } = await supabase
        .from("lojas")
        .select("id")
        .eq("tenant_id", membro.tenant_id)
        .eq("ativa", true)
        .order("is_principal", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      lojaId = principal?.id ?? null;
    }

    const tools = buildLuBotOperacionalTools(supabase, {
      tenantId: membro.tenant_id,
      lojaId,
      userId,
    });

    // Tools financeiras/administrativas: só admin e gerente
    const TOOLS_RESTRITAS = [
      "lancar_despesa",
      "lancar_receita",
      "consultar_caixa",
      "listar_contas_pendentes",
      "resumo_financeiro_periodo",
      "consultar_margem_periodo",
    ] as const;

    if (!isAdmin) {
      for (const t of TOOLS_RESTRITAS) {
        delete (tools as any)[t];
      }
    }

    const messages: ModelMessage[] = data.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })) as ModelMessage[];

    const gateway = createLovableAiGatewayProvider(apiKey);
    const model = gateway("google/gemini-3-flash-preview");

    try {
      const result = await generateText({
        model,
        system: SYSTEM,
        messages,
        tools,
        stopWhen: ({ steps }) => (steps?.length ?? 0) >= 8,
      });

      const toolCalls = (result.steps ?? []).flatMap((s: any) =>
        (s.toolCalls || []).map((tc: any) => ({ name: tc.toolName, input: tc.input })),
      );

      // Aprendizado passivo: registra tool_call por categoria
      try {
        const { TOOL_TO_CATEGORIA } = await import("./widgets-catalog");
        const eventos = toolCalls
          .map((tc) => {
            const cat = TOOL_TO_CATEGORIA[tc.name];
            return cat
              ? {
                  tenant_id: membro.tenant_id,
                  user_id: userId,
                  tipo: "tool_call" as const,
                  categoria: cat,
                  payload: { tool: tc.name },
                }
              : null;
          })
          .filter(Boolean);
        if (eventos.length > 0) {
          await supabase.from("lu_eventos_uso").insert(eventos as any);
        }
      } catch {
        // silencia — aprendizado é best-effort
      }

      return {
        text: result.text?.trim() || "Pronto.",
        tool_calls: toolCalls,
      };
    } catch (e: any) {
      const msg = String(e?.message || e);
      if (msg.includes("429"))
        return { error: "Muitas requisições. Tente novamente em alguns segundos." };
      if (msg.includes("402"))
        return { error: "Créditos de IA esgotados. Adicione créditos no workspace." };
      return { error: msg };
    }
  });
