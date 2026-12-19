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
import { gerarPixCopiaECola } from "../pix";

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

    // Vendedora: a Lu separa a peça (reserva com validade), avisa quando voltar ao
    // estoque, sugere looks e envia o PIX. A baixa do estoque e o fechamento da venda
    // continuam com a equipe, depois que o pagamento é confirmado.
    reservar_peca: tool({
      description:
        "Separa (reserva) uma peça para a cliente por tempo limitado. Use quando ela disser que quer a peça. Confirme tamanho/cor antes. Se não houver estoque disponível, ofereça a lista de espera.",
      inputSchema: z.object({
        variante_id: z.string().uuid(),
        nome: z.string().min(1),
        telefone: z.string().min(8),
        horas: z.number().int().min(1).max(72).default(24),
      }),
      execute: async ({ variante_id, nome, telefone, horas }) => {
        const { data, error } = await supabase.rpc("fn_reservar_peca_core", {
          _tenant: ctx.tenantId,
          _loja: ctx.lojaId,
          _variante: variante_id,
          _cliente: null,
          _nome: nome,
          _tel: telefone,
          _qtd: 1,
          _sinal: 0,
          _horas: horas,
          _origem: "lubot",
          _obs: null,
          _user: null,
        });
        if (error)
          return {
            erro: "Sem estoque disponível dessa peça agora. Ofereça entrar na lista de espera.",
          };
        return {
          ok: true,
          reserva: data,
          instrucao: `Diga que a peça está separada por ${horas}h e ofereça enviar o PIX.`,
        };
      },
    }),

    entrar_lista_espera: tool({
      description:
        "Coloca a cliente na lista de espera de um produto sem estoque; ela é avisada automaticamente quando chegar.",
      inputSchema: z.object({
        produto_id: z.string().uuid(),
        nome: z.string().min(1),
        telefone: z.string().min(8),
        tamanho: z.string().optional(),
        cor: z.string().optional(),
      }),
      execute: async ({ produto_id, nome, telefone, tamanho, cor }) => {
        const { error } = await supabase.from("lista_espera").insert({
          tenant_id: ctx.tenantId,
          produto_id,
          cliente_nome: nome,
          telefone,
          tamanho: tamanho ?? null,
          cor: cor ?? null,
          origem: "lubot",
        });
        if (error) return { erro: "Não consegui registrar agora." };
        return { ok: true };
      },
    }),

    montar_look: tool({
      description:
        "Sugere peças que combinam com um produto (look completo), com preço e disponibilidade.",
      inputSchema: z.object({ produto_id: z.string().uuid() }),
      execute: async ({ produto_id }) => {
        const { data, error } = await supabase.rpc("fn_sugerir_look_core", {
          _tenant: ctx.tenantId,
          _produto: produto_id,
          _limite: 3,
        });
        if (error) return { erro: error.message };
        return {
          sugestoes: ((data as any[]) || []).map((x) => ({
            produto_id: x.produto_id,
            nome: x.nome,
            preco: fmtBRL(x.preco_venda || 0),
            disponivel: x.disponivel,
            motivo: x.motivo,
          })),
        };
      },
    }),

    enviar_pix: tool({
      description:
        "Gera o PIX copia-e-cola da loja com o valor informado (em reais). Use depois que a cliente confirmar a compra. Nunca invente chave PIX: se a loja não configurou, escale para humano.",
      inputSchema: z.object({
        valor_reais: z.number().positive().max(50000),
        referencia: z.string().max(20).optional(),
      }),
      execute: async ({ valor_reais, referencia }) => {
        const { data } = await supabase
          .from("tenants")
          .select("store_name, settings")
          .eq("id", ctx.tenantId)
          .maybeSingle();
        const pix = ((data as any)?.settings?.pix ?? {}) as {
          chave?: string;
          nome?: string;
          cidade?: string;
        };
        if (!pix.chave)
          return { erro: "A loja ainda não configurou a chave PIX. Escale para um atendente." };
        const codigo = gerarPixCopiaECola({
          chave: pix.chave,
          nome: pix.nome || (data as any)?.store_name || "Loja",
          cidade: pix.cidade || "Brasil",
          valorCentavos: Math.round(valor_reais * 100),
          txid: referencia,
        });
        return {
          ok: true,
          copia_e_cola: codigo,
          instrucao:
            "Envie o código em uma mensagem separada e peça o comprovante. Avise que a equipe confirma o pagamento e finaliza o pedido.",
        };
      },
    }),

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
