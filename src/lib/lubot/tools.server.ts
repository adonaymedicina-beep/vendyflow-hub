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
          .select("id, nome, total_compras, vendas_count, ultima_compra, saldo_fidelidade, segmento")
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

    criar_pedido_rascunho: tool({
      description:
        "Monta um resumo de pedido (rascunho, NÃO finaliza venda) com os itens. Retorna itens, total e um id temporário. Confirme com o cliente antes de gerar link.",
      inputSchema: z.object({
        cliente_id: z.string().uuid().nullable().optional(),
        itens: z.array(
          z.object({
            variante_id: z.string().uuid(),
            quantidade: z.number().int().positive(),
          }),
        ),
      }),
      execute: async ({ cliente_id, itens }) => {
        const ids = itens.map((i) => i.variante_id);
        const { data: variantes } = await supabase
          .from("produto_variantes")
          .select("id, estoque, produtos(nome, preco_venda, tenant_id)")
          .in("id", ids);
        if (!variantes) return { erro: "Variantes não encontradas" };
        let total = 0;
        const detalhes = itens
          .map((i) => {
            const v = variantes.find((x) => x.id === i.variante_id) as any;
            if (!v || v.produtos?.tenant_id !== ctx.tenantId) return null;
            const preco = v.produtos?.preco_venda || 0;
            const semEstoque = (v.estoque ?? 0) < i.quantidade;
            const sub = preco * i.quantidade;
            total += sub;
            return {
              nome: v.produtos.nome,
              qtd: i.quantidade,
              subtotal: fmtBRL(sub),
              aviso_estoque: semEstoque ? "Estoque insuficiente" : null,
            };
          })
          .filter(Boolean);

        return {
          rascunho_id: crypto.randomUUID(),
          itens: detalhes,
          total: fmtBRL(total),
          total_centavos: total,
          cliente_id,
          instrucao:
            "Rascunho não persistido. Confirme com o cliente antes de chamar gerar_link_pagamento.",
        };
      },
    }),

    gerar_link_pagamento: tool({
      description: "Gera link de pagamento (Pix) para o valor em centavos. Use APÓS confirmação do cliente.",
      inputSchema: z.object({
        valor_centavos: z.number().int().positive(),
        descricao: z.string(),
        cliente_id: z.string().uuid().nullable().optional(),
      }),
      execute: async ({ valor_centavos, descricao }) => {
        // TODO: integração real de pagamento pendente (prompt separado).
        return {
          link: `https://pay.exemplo.com/${crypto.randomUUID()}`,
          valor: fmtBRL(valor_centavos),
          descricao,
          aviso: "Integração de pagamento real pendente — link de exemplo.",
        };
      },
    }),

    registrar_followup: tool({
      description: "Agenda uma mensagem futura para o cliente (ex: lembrete, retomada de carrinho).",
      inputSchema: z.object({
        mensagem: z.string(),
        minutos: z.number().int().positive().max(60 * 24 * 30),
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
        return { ok: true, motivo, instrucao: "Avise o cliente que um atendente humano vai responder em breve." };
      },
    }),
  };
}
