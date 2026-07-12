/**
 * VENDY360-DOC — Lu Bot — Tools
 * Arquivo: src/lib/lubot/tools.server.ts
 *
 * Function calling: ferramentas que a IA pode invocar.
 * Alinhado ao schema real: produtos.preco_venda (centavos), produtos.categoria_id
 * -> categorias.nome, produto_variantes SEM sku/preco (preço é a nível de produto).
 */

import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { LuBotContext } from "./prompt.server";

const fmtBRL = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;

export function buildLuBotTools(supabase: SupabaseClient, ctx: LuBotContext) {
  return {
    buscar_produtos: tool({
      description:
        "Busca produtos ATIVOS por nome, categoria ou descrição na loja atual. Retorna até 5 resultados com preço (do produto) e estoque somado das variantes.",
      inputSchema: z.object({
        termo: z.string().describe("Texto da busca: nome, categoria ou descrição"),
      }),
      execute: async ({ termo }) => {
        const { data, error } = await supabase
          .from("produtos")
          .select(
            "id, nome, descricao, preco_venda, sku, ativo, loja_id, categoria_id, categorias(nome), produto_variantes(id, nome, cor, tamanho, estoque)",
          )
          .eq("tenant_id", ctx.tenantId)
          .eq("ativo", true)
          .eq("produto_variantes.ativo", true)
          .or(`loja_id.eq.${ctx.lojaId},loja_id.is.null`)
          .or(`nome.ilike.%${termo}%,descricao.ilike.%${termo}%`)
          .limit(5);

        if (error) return { erro: error.message };
        return {
          produtos: (data || []).map((p: any) => ({
            id: p.id,
            nome: p.nome,
            sku: p.sku,
            categoria: p.categorias?.nome ?? null,
            preco: fmtBRL(p.preco_venda || 0),
            estoque_total: (p.produto_variantes || []).reduce(
              (s: number, v: any) => s + (v.estoque || 0),
              0,
            ),
            variantes: (p.produto_variantes || []).map((v: any) => ({
              id: v.id,
              nome: v.nome,
              cor: v.cor,
              tamanho: v.tamanho,
              estoque: v.estoque,
            })),
          })),
        };
      },
    }),

    consultar_estoque: tool({
      description: "Consulta o estoque e o preço de uma variante específica.",
      inputSchema: z.object({ variante_id: z.string().uuid() }),
      execute: async ({ variante_id }) => {
        const { data, error } = await supabase
          .from("produto_variantes")
          .select("id, nome, cor, tamanho, estoque, produtos(nome, preco_venda, tenant_id, ativo)")
          .eq("id", variante_id)
          .maybeSingle();
        if (error || !data) return { erro: "Variante não encontrada" };
        const prod = (data as any).produtos;
        if (prod?.tenant_id !== ctx.tenantId) return { erro: "Não autorizado" };
        return {
          variante: (data as any).nome,
          cor: (data as any).cor,
          tamanho: (data as any).tamanho,
          estoque: (data as any).estoque,
          preco: fmtBRL(prod?.preco_venda || 0),
          ativo: prod?.ativo ?? true,
        };
      },
    }),

    buscar_cliente: tool({
      description: "Busca dados do cliente por telefone (já no contexto da conversa).",
      inputSchema: z.object({ telefone: z.string() }),
      execute: async ({ telefone }) => {
        const limpo = telefone.replace(/\D/g, "");
        const { data } = await supabase
          .from("clientes")
          .select(
            "id, nome, total_compras, vendas_count, ultima_compra, saldo_fidelidade, segmento",
          )
          .eq("tenant_id", ctx.tenantId)
          .ilike("whatsapp", `%${limpo.slice(-9)}%`)
          .limit(1)
          .maybeSingle();
        if (!data) return { cliente: null };
        return {
          cliente: {
            id: data.id,
            nome: data.nome,
            total_gasto: fmtBRL(data.total_compras || 0),
            compras: data.vendas_count,
            segmento: data.segmento,
            ultima_compra: data.ultima_compra,
            saldo_fidelidade: data.saldo_fidelidade,
          },
        };
      },
    }),

    // Ferramentas de fechamento de venda foram removidas de propósito.
    // A IA NÃO fecha vendas: ao detectar intenção de compra, deve chamar
    // escalar_humano para que um atendente conduza o fechamento.

    registrar_followup: tool({
      description:
        "Agenda uma mensagem futura para o cliente (ex: lembrete, retomada de carrinho).",
      inputSchema: z.object({
        mensagem: z.string(),
        minutos: z
          .number()
          .int()
          .positive()
          .max(60 * 24 * 30),
        telefone: z.string(),
      }),
      execute: async ({ mensagem, minutos, telefone }) => {
        const agendado_para = new Date(Date.now() + minutos * 60_000).toISOString();
        const { error } = await supabase.from("fila_mensagens").insert({
          tenant_id: ctx.tenantId,
          telefone,
          mensagem,
          agendado_para,
        });
        if (error) return { erro: error.message };
        return { ok: true, agendado_para };
      },
    }),

    escalar_humano: tool({
      description: "Pausa a IA e marca a conversa para um atendente humano assumir.",
      inputSchema: z.object({ motivo: z.string() }),
      execute: async ({ motivo }) => {
        return {
          ok: true,
          motivo,
          instrucao: "Avise o cliente que um atendente humano vai responder em breve.",
        };
      },
    }),
  };
}
