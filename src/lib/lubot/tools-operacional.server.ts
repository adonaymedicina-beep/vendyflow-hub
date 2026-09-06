/**
 * VENDY360-DOC — Lu Bot — Tools Operacional
 * Arquivo: src/lib/lubot/tools-operacional.server.ts
 *
 * Ferramentas operacionais (consultas/atualizações no sistema).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toDateISO } from "@/lib/format";

const reaisParaCents = (v: number) => Math.round(v * 100);
const fmt = (c: number) => `R$ ${(c / 100).toFixed(2).replace(".", ",")}`;

export interface OperacionalCtx {
  tenantId: string;
  lojaId: string | null; // null = consolidado / loja principal
  userId: string;
}

/**
 * Tools operacionais para a Lu-Bot in-system.
 * Usa o cliente Supabase autenticado (RLS aplica como o usuário logado).
 */
export function buildLuBotOperacionalTools(supabase: SupabaseClient, ctx: OperacionalCtx) {
  return {
    lancar_despesa: tool({
      description:
        "Lança uma despesa (saída) em lancamentos_financeiros. Use quando o usuário disser algo como 'gastei X em Y', 'paguei conta de luz', 'comprei material'. Sempre confirme valor e descrição antes.",
      inputSchema: z.object({
        valor_reais: z.number().positive().describe("Valor em reais (ex: 150.50)"),
        descricao: z.string().min(2).describe("Descrição curta da despesa"),
        categoria: z
          .string()
          .optional()
          .describe("Ex: aluguel, energia, agua, internet, fornecedor, marketing, salario, outros"),
        metodo_pagamento: z
          .enum(["dinheiro", "pix", "cartao_debito", "cartao_credito", "boleto", "transferencia"])
          .optional(),
        pago: z
          .boolean()
          .default(true)
          .describe("True = já foi pago hoje. False = é uma conta a pagar futura"),
        data_vencimento: z.string().optional().describe("YYYY-MM-DD se for futura"),
      }),
      execute: async (i) => {
        const valor = reaisParaCents(i.valor_reais);
        const hojeISO = new Date().toISOString().slice(0, 10);
        const vencimento = i.data_vencimento || hojeISO;
        const { data, error } = await supabase
          .from("lancamentos_financeiros")
          .insert({
            tenant_id: ctx.tenantId,
            loja_id: ctx.lojaId,
            tipo: "despesa",
            valor,
            descricao: i.descricao,
            categoria: i.categoria || "outros",
            metodo_pagamento: i.metodo_pagamento || null,
            status: i.pago ? "pago" : "pendente",
            data_pagamento: i.pago ? new Date().toISOString() : null,
            data_vencimento: vencimento,
          })
          .select("id")
          .single();
        if (error) return { erro: error.message };
        return {
          ok: true,
          id: data.id,
          mensagem: `Despesa de ${fmt(valor)} lançada (${i.descricao}).`,
        };
      },
    }),

    lancar_receita: tool({
      description:
        "Lança uma receita avulsa (entrada que não é venda). Ex: 'recebi 200 de bonificação', 'entrou aluguel'.",
      inputSchema: z.object({
        valor_reais: z.number().positive(),
        descricao: z.string().min(2),
        categoria: z.string().optional(),
        metodo_pagamento: z
          .enum(["dinheiro", "pix", "cartao_debito", "cartao_credito", "boleto", "transferencia"])
          .optional(),
      }),
      execute: async (i) => {
        const valor = reaisParaCents(i.valor_reais);
        const { data, error } = await supabase
          .from("lancamentos_financeiros")
          .insert({
            tenant_id: ctx.tenantId,
            loja_id: ctx.lojaId,
            tipo: "receita",
            valor,
            descricao: i.descricao,
            categoria: i.categoria || "outros",
            metodo_pagamento: i.metodo_pagamento || null,
            status: "pago",
            data_pagamento: new Date().toISOString(),
          })
          .select("id")
          .single();
        if (error) return { erro: error.message };
        return { ok: true, id: data.id, mensagem: `Receita de ${fmt(valor)} lançada.` };
      },
    }),

    consultar_vendas_hoje: tool({
      description: "Resumo de vendas do dia atual (quantidade e total).",
      inputSchema: z.object({}),
      execute: async () => {
        const inicio = new Date();
        inicio.setHours(0, 0, 0, 0);
        let q = supabase
          .from("vendas")
          .select("total")
          .eq("tenant_id", ctx.tenantId)
          .eq("status", "finalizada")
          .neq("status", "cancelada")
          .gte("created_at", inicio.toISOString());
        if (ctx.lojaId) q = q.eq("loja_id", ctx.lojaId);
        const { data, error } = await q;
        if (error) return { erro: error.message };
        const total = (data || []).reduce((s, v: any) => s + (v.total || 0), 0);
        return {
          quantidade: data?.length || 0,
          total_centavos: total,
          total_formatado: fmt(total),
        };
      },
    }),

    consultar_caixa: tool({
      description: "Saldo do caixa atual (sessão aberta) + entradas/saídas do dia.",
      inputSchema: z.object({}),
      execute: async () => {
        let qS = supabase
          .from("caixa_sessoes")
          .select("id, saldo_inicial, aberto_em")
          .eq("tenant_id", ctx.tenantId)
          .eq("status", "aberto");
        if (ctx.lojaId) qS = qS.eq("loja_id", ctx.lojaId);
        const { data: sessao } = await qS
          .order("aberto_em", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!sessao) return { mensagem: "Não há caixa aberto no momento." };
        const { data: movs } = await supabase
          .from("caixa_movimentacoes")
          .select("tipo, valor")
          .eq("sessao_id", sessao.id);
        const entradas = (movs || [])
          .filter((m: any) => m.tipo === "entrada" || m.tipo === "venda")
          .reduce((s, m: any) => s + (m.valor || 0), 0);
        const saidas = (movs || [])
          .filter((m: any) => m.tipo === "saida" || m.tipo === "sangria")
          .reduce((s, m: any) => s + (m.valor || 0), 0);
        const saldo = (sessao.saldo_inicial || 0) + entradas - saidas;
        return {
          aberto_desde: sessao.aberto_em,
          saldo_inicial: fmt(sessao.saldo_inicial || 0),
          entradas: fmt(entradas),
          saidas: fmt(saidas),
          saldo_atual: fmt(saldo),
        };
      },
    }),

    listar_contas_pendentes: tool({
      description: "Lista despesas pendentes (a pagar) ordenadas por vencimento.",
      inputSchema: z.object({ limite: z.number().int().positive().max(20).default(10) }),
      execute: async ({ limite }) => {
        let q = supabase
          .from("lancamentos_financeiros")
          .select("id, descricao, valor, data_vencimento, categoria")
          .eq("tenant_id", ctx.tenantId)
          .eq("tipo", "despesa")
          .eq("status", "pendente")
          .order("data_vencimento", { ascending: true, nullsFirst: false })
          .limit(limite);
        if (ctx.lojaId) q = q.eq("loja_id", ctx.lojaId);
        const { data, error } = await q;
        if (error) return { erro: error.message };
        const total = (data || []).reduce((s, l: any) => s + (l.valor || 0), 0);
        return {
          contas: (data || []).map((l: any) => ({
            id: l.id,
            descricao: l.descricao,
            valor: fmt(l.valor),
            vencimento: l.data_vencimento,
            categoria: l.categoria,
          })),
          total_pendente: fmt(total),
        };
      },
    }),

    resumo_financeiro_periodo: tool({
      description: "Resumo de receitas e despesas (pagas) em um período. Default: mês atual.",
      inputSchema: z.object({
        data_inicio: z.string().optional().describe("YYYY-MM-DD"),
        data_fim: z.string().optional().describe("YYYY-MM-DD"),
      }),
      execute: async ({ data_inicio, data_fim }) => {
        const hoje = new Date();
        const ini =
          data_inicio ||
          new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString().slice(0, 10);
        const fim = data_fim || hoje.toISOString().slice(0, 10);
        let q = supabase
          .from("lancamentos_financeiros")
          .select("tipo, valor")
          .eq("tenant_id", ctx.tenantId)
          .eq("status", "pago")
          .gte("data_pagamento", `${ini}T00:00:00`)
          .lte("data_pagamento", `${fim}T23:59:59`);
        if (ctx.lojaId) q = q.eq("loja_id", ctx.lojaId);
        const { data, error } = await q;
        if (error) return { erro: error.message };
        const receitas = (data || [])
          .filter((l: any) => l.tipo === "receita")
          .reduce((s, l: any) => s + (l.valor || 0), 0);
        const despesas = (data || [])
          .filter((l: any) => l.tipo === "despesa")
          .reduce((s, l: any) => s + (l.valor || 0), 0);
        return {
          periodo: { inicio: ini, fim },
          receitas: fmt(receitas),
          despesas: fmt(despesas),
          resultado: fmt(receitas - despesas),
        };
      },
    }),

    consultar_clientes_inativos: tool({
      description:
        "Lista clientes que não compram há mais de N dias. Use quando o usuário perguntar sobre clientes inativos, quem sumiu, quem não volta, clientes em risco.",
      inputSchema: z.object({
        dias: z
          .number()
          .int()
          .min(1)
          .max(365)
          .default(60)
          .describe("Mínimo de dias sem compra. Default: 60"),
        limite: z
          .number()
          .int()
          .min(1)
          .max(20)
          .default(10)
          .describe("Quantidade máxima de clientes"),
      }),
      execute: async ({ dias, limite }) => {
        const corte = new Date(Date.now() - dias * 86400000).toISOString();
        const { data, error } = await supabase
          .from("clientes")
          .select("id, nome, ultima_compra, total_compras, segmento, whatsapp")
          .eq("tenant_id", ctx.tenantId)
          .eq("ativo", true)
          .lt("ultima_compra", corte)
          .order("ultima_compra", { ascending: true })
          .limit(limite);
        if (error) return { erro: error.message };
        const fmt = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
        return {
          clientes_inativos: (data || []).map((c: any) => ({
            nome: c.nome,
            ultima_compra: c.ultima_compra
              ? new Date(c.ultima_compra).toLocaleDateString("pt-BR")
              : "Nunca",
            dias_sem_comprar: c.ultima_compra
              ? Math.floor((Date.now() - new Date(c.ultima_compra).getTime()) / 86400000)
              : 999,
            total_gasto: fmt(c.total_compras ?? 0),
            segmento: c.segmento ?? "não classificado",
            tem_whatsapp: !!c.whatsapp,
          })),
          total_encontrados: data?.length ?? 0,
        };
      },
    }),

    consultar_estoque_critico: tool({
      description:
        "Lista produtos com estoque baixo (abaixo de um limite). Use quando o usuário perguntar sobre produtos acabando, estoque crítico, o que está em falta, risco de ruptura.",
      inputSchema: z.object({
        limite_estoque: z
          .number()
          .int()
          .min(0)
          .max(20)
          .default(5)
          .describe("Estoque máximo para considerar crítico. Default: 5"),
      }),
      execute: async ({ limite_estoque }) => {
        const { data, error } = await supabase
          .from("produto_variantes")
          .select(
            "id, nome, cor, tamanho, estoque, produtos(id, nome, tenant_id, ativo, preco_venda, categoria_id, categorias(nome))",
          )
          .eq("ativo", true)
          .lte("estoque", limite_estoque)
          .gte("estoque", 0)
          .order("estoque", { ascending: true })
          .limit(30);

        if (error) return { erro: error.message };
        const fmt = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
        const filtrados = (data || []).filter(
          (v: any) => v.produtos?.tenant_id === ctx.tenantId && v.produtos?.ativo !== false,
        );
        return {
          produtos_criticos: filtrados.slice(0, 15).map((v: any) => ({
            produto: v.produtos?.nome ?? "Desconhecido",
            variante: v.nome,
            categoria: v.produtos?.categorias?.nome ?? "—",
            estoque: v.estoque,
            preco: fmt(v.produtos?.preco_venda ?? 0),
            status: v.estoque === 0 ? "ESGOTADO" : "CRÍTICO",
          })),
          total: filtrados.length,
        };
      },
    }),

    consultar_melhores_clientes: tool({
      description:
        "Lista os clientes que mais compraram (por valor total). Use quando o usuário perguntar sobre top clientes, melhores clientes, clientes VIP, quem mais compra.",
      inputSchema: z.object({
        limite: z
          .number()
          .int()
          .min(1)
          .max(20)
          .default(10)
          .describe("Quantidade de clientes. Default: 10"),
      }),
      execute: async ({ limite }) => {
        const { data, error } = await supabase
          .from("clientes")
          .select("id, nome, total_compras, vendas_count, ticket_medio, ultima_compra, segmento")
          .eq("tenant_id", ctx.tenantId)
          .eq("ativo", true)
          .gt("total_compras", 0)
          .order("total_compras", { ascending: false })
          .limit(limite);
        if (error) return { erro: error.message };
        const fmt = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
        return {
          melhores_clientes: (data || []).map((c: any, i: number) => ({
            posicao: i + 1,
            nome: c.nome,
            total_gasto: fmt(c.total_compras ?? 0),
            numero_compras: c.vendas_count ?? 0,
            ticket_medio: fmt(c.ticket_medio ?? 0),
            ultima_compra: c.ultima_compra
              ? new Date(c.ultima_compra).toLocaleDateString("pt-BR")
              : "—",
            segmento: c.segmento ?? "não classificado",
          })),
        };
      },
    }),

    consultar_margem_periodo: tool({
      description:
        "Calcula a margem de contribuição do período: receita de vendas menos despesas lançadas. Use quando o usuário perguntar sobre margem, lucro, resultado, quanto sobrou, análise financeira.",
      inputSchema: z.object({
        dias: z
          .number()
          .int()
          .min(1)
          .max(365)
          .default(30)
          .describe("Período em dias a analisar. Default: 30 (último mês)"),
      }),
      execute: async ({ dias }) => {
        const corte = new Date(Date.now() - dias * 86400000).toISOString();
        const fmt = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;

        const [{ data: vendas }, { data: lancamentos }] = await Promise.all([
          supabase
            .from("vendas")
            .select("total")
            .eq("tenant_id", ctx.tenantId)
            .eq("status", "finalizada")
            .neq("status", "cancelada")
            .gte("created_at", corte),
          supabase
            .from("lancamentos_financeiros")
            .select("valor, tipo")
            .eq("tenant_id", ctx.tenantId)
            .gte("created_at", corte),
        ]);

        const receita = (vendas || []).reduce((s: number, v: any) => s + (v.total ?? 0), 0);
        const despesas = (lancamentos || [])
          .filter((l: any) => l.tipo === "despesa")
          .reduce((s: number, l: any) => s + (l.valor ?? 0), 0);
        const resultado = receita - despesas;
        const margem = receita > 0 ? Math.round((resultado / receita) * 100) : 0;

        return {
          periodo: `Últimos ${dias} dias`,
          receita_vendas: fmt(receita),
          total_despesas: fmt(despesas),
          resultado: fmt(resultado),
          margem_percentual: `${margem}%`,
          status: resultado >= 0 ? "positivo" : "negativo",
        };
      },
    }),
  };
}
