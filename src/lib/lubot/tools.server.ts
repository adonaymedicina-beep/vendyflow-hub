/**
 * VENDY360-DOC — Lu Bot — Tools
 * Arquivo: src/lib/lubot/tools.server.ts
 *
 * Function calling: ferramentas que a IA pode invocar.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { LuBotContext } from "./prompt.server";

const fmtBRL = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;

export function buildLuBotTools(supabase: SupabaseClient, ctx: LuBotContext) {
  return {
    buscar_produtos: tool({
      description: "Busca produtos por nome, categoria ou descrição na loja atual. Retorna até 5 resultados com preço e estoque.",
      inputSchema: z.object({
        termo: z.string().describe("Texto da busca: nome, categoria ou descrição"),
      }),
      execute: async ({ termo }) => {
        const { data, error } = await supabase
          .from("produtos")
          .select("id, nome, descricao, preco, categoria, produto_variantes(id, sku, estoque, preco)")
          .eq("tenant_id", ctx.tenantId)
          .or(`nome.ilike.%${termo}%,descricao.ilike.%${termo}%,categoria.ilike.%${termo}%`)
          .limit(5);
        if (error) return { erro: error.message };
        return {
          produtos: (data || []).map((p: any) => ({
            id: p.id,
            nome: p.nome,
            categoria: p.categoria,
            preco: fmtBRL(p.preco || 0),
            estoque_total: (p.produto_variantes || []).reduce((s: number, v: any) => s + (v.estoque || 0), 0),
            variantes: (p.produto_variantes || []).map((v: any) => ({
              id: v.id,
              sku: v.sku,
              estoque: v.estoque,
              preco: fmtBRL(v.preco || p.preco || 0),
            })),
          })),
        };
      },
    }),

    consultar_estoque: tool({
      description: "Consulta o estoque de uma variante específica.",
      inputSchema: z.object({ variante_id: z.string().uuid() }),
      execute: async ({ variante_id }) => {
        const { data, error } = await supabase
          .from("produto_variantes")
          .select("id, sku, estoque, preco, produtos(nome, tenant_id)")
          .eq("id", variante_id)
          .maybeSingle();
        if (error || !data) return { erro: "Variante não encontrada" };
        if ((data as any).produtos?.tenant_id !== ctx.tenantId) return { erro: "Não autorizado" };
        return { estoque: data.estoque, preco: fmtBRL(data.preco || 0) };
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
      description: "Cria um rascunho de pedido (não finaliza venda) com os itens. Retorna resumo e id.",
      inputSchema: z.object({
        cliente_id: z.string().uuid().nullable().optional(),
        itens: z.array(z.object({
          variante_id: z.string().uuid(),
          quantidade: z.number().int().positive(),
        })),
      }),
      execute: async ({ cliente_id, itens }) => {
        const ids = itens.map((i) => i.variante_id);
        const { data: variantes } = await supabase
          .from("produto_variantes")
          .select("id, preco, estoque, produtos(nome, preco, tenant_id)")
          .in("id", ids);
        if (!variantes) return { erro: "Variantes não encontradas" };
        let total = 0;
        const detalhes = itens.map((i) => {
          const v = variantes.find((x) => x.id === i.variante_id) as any;
          if (!v || v.produtos?.tenant_id !== ctx.tenantId) return null;
          const preco = v.preco || v.produtos?.preco || 0;
          const sub = preco * i.quantidade;
          total += sub;
          return { nome: v.produtos.nome, qtd: i.quantidade, subtotal: fmtBRL(sub) };
        }).filter(Boolean);

        return {
          rascunho_id: crypto.randomUUID(),
          itens: detalhes,
          total: fmtBRL(total),
          total_centavos: total,
          cliente_id,
          instrucao: "Confirme com o cliente antes de chamar gerar_link_pagamento.",
        };
      },
    }),

    gerar_link_pagamento: tool({
      description: "Gera link de pagamento (Pix) para o valor informado em centavos. Use APÓS confirmação do cliente.",
      inputSchema: z.object({
        valor_centavos: z.number().int().positive(),
        descricao: z.string(),
        cliente_id: z.string().uuid().nullable().optional(),
      }),
      execute: async ({ valor_centavos, descricao }) => {
        // TODO: integrar Asaas/Abacate (já existem libs no projeto).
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
