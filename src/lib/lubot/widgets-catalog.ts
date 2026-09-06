/**
 * VENDY360-DOC — Catálogo de Widgets da Lu
 * Arquivo: src/lib/lubot/widgets-catalog.ts
 *
 * Define os widgets/insights que a Lu pode exibir no início do chat.
 * Cada widget tem um slug, categoria (usada pelo aprendizado) e um
 * fetcher server-side que retorna dados prontos pra render.
 *
 * Convenções:
 *  - Fetchers rodam com o supabase autenticado do usuário (RLS aplica).
 *  - Retornam { title, valor, tone, cta? } ou null (quando não há dado relevante).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { toDateISO } from "@/lib/format";

export type WidgetTone = "info" | "success" | "warning" | "danger" | "neutral";
export type WidgetCategoria =
  | "financeiro"
  | "estoque"
  | "clientes"
  | "vendas"
  | "metas"
  | "operacional";

export interface WidgetResult {
  slug: string;
  categoria: WidgetCategoria;
  label: string;
  icone: string; // lucide icon name
  titulo: string;
  valor: string;
  descricao?: string;
  tone: WidgetTone;
  cta_pergunta?: string; // pergunta a enviar pra Lu ao clicar "ver detalhes"
}

export interface WidgetCtx {
  tenantId: string;
  lojaId: string | null;
  userId: string;
}

interface WidgetDef {
  slug: string;
  categoria: WidgetCategoria;
  label: string;
  descricao: string;
  icone: string;
  peso_base: number; // fallback score
  fetch: (supabase: SupabaseClient, ctx: WidgetCtx) => Promise<WidgetResult | null>;
}

const fmt = (c: number) => `R$ ${(c / 100).toFixed(2).replace(".", ",")}`;

export const WIDGETS: WidgetDef[] = [
  {
    slug: "contas_vencendo",
    categoria: "financeiro",
    label: "Contas vencendo",
    descricao: "Despesas a pagar nos próximos 7 dias",
    icone: "AlertCircle",
    peso_base: 10,
    fetch: async (supabase, ctx) => {
      const hoje = new Date().toISOString().slice(0, 10);
      const em7 = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      let q = supabase
        .from("lancamentos_financeiros")
        .select("valor, data_vencimento")
        .eq("tenant_id", ctx.tenantId)
        .eq("tipo", "despesa")
        .eq("status", "pendente")
        .gte("data_vencimento", hoje)
        .lte("data_vencimento", em7);
      if (ctx.lojaId) q = q.eq("loja_id", ctx.lojaId);
      const { data } = await q;
      const total = (data || []).reduce((s, l: any) => s + (l.valor || 0), 0);
      const qtd = data?.length || 0;
      if (qtd === 0) return null;
      return {
        slug: "contas_vencendo",
        categoria: "financeiro",
        label: "Contas vencendo",
        icone: "AlertCircle",
        titulo: `${qtd} conta${qtd > 1 ? "s" : ""} vencendo em 7 dias`,
        valor: fmt(total),
        tone: qtd > 3 ? "danger" : "warning",
        cta_pergunta: "Quais contas estão vencendo nos próximos dias?",
      };
    },
  },
  {
    slug: "estoque_critico",
    categoria: "estoque",
    label: "Estoque crítico",
    descricao: "Produtos com estoque baixo ou esgotado",
    icone: "Package",
    peso_base: 8,
    fetch: async (supabase, ctx) => {
      const { data } = await supabase
        .from("produto_variantes")
        .select("estoque, produtos!inner(tenant_id)")
        .lte("estoque", 5)
        .gte("estoque", 0)
        .eq("ativo", true)
        .eq("produtos.tenant_id", ctx.tenantId)
        .limit(50);
      const qtd = data?.length || 0;
      if (qtd === 0) return null;
      const esgotados = (data || []).filter((v: any) => v.estoque === 0).length;
      return {
        slug: "estoque_critico",
        categoria: "estoque",
        label: "Estoque crítico",
        icone: "Package",
        titulo: `${qtd} produto${qtd > 1 ? "s" : ""} com estoque crítico`,
        valor: esgotados > 0 ? `${esgotados} esgotado${esgotados > 1 ? "s" : ""}` : "Ver lista",
        tone: esgotados > 0 ? "danger" : "warning",
        cta_pergunta: "Quais produtos estão com estoque crítico?",
      };
    },
  },
  {
    slug: "clientes_inativos",
    categoria: "clientes",
    label: "Clientes sumidos",
    descricao: "Clientes que não compram há mais de 60 dias",
    icone: "UserX",
    peso_base: 5,
    fetch: async (supabase, ctx) => {
      const corte = new Date(Date.now() - 60 * 86400000).toISOString();
      const { count } = await supabase
        .from("clientes")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", ctx.tenantId)
        .eq("ativo", true)
        .lt("ultima_compra", corte);
      if (!count) return null;
      return {
        slug: "clientes_inativos",
        categoria: "clientes",
        label: "Clientes sumidos",
        icone: "UserX",
        titulo: `${count} cliente${count > 1 ? "s" : ""} sem comprar há 60+ dias`,
        valor: "Reativar",
        tone: "warning",
        cta_pergunta: "Quais clientes sumiram nos últimos 60 dias?",
      };
    },
  },
  {
    slug: "vendas_hoje",
    categoria: "vendas",
    label: "Vendas de hoje",
    descricao: "Faturamento do dia",
    icone: "TrendingUp",
    peso_base: 6,
    fetch: async (supabase, ctx) => {
      const inicio = new Date();
      inicio.setHours(0, 0, 0, 0);
      let q = supabase
        .from("vendas")
        .select("total")
        .eq("tenant_id", ctx.tenantId)
        .eq("status", "finalizada")
        .gte("created_at", inicio.toISOString());
      if (ctx.lojaId) q = q.eq("loja_id", ctx.lojaId);
      const { data } = await q;
      const qtd = data?.length || 0;
      const total = (data || []).reduce((s, v: any) => s + (v.total || 0), 0);
      return {
        slug: "vendas_hoje",
        categoria: "vendas",
        label: "Vendas de hoje",
        icone: "TrendingUp",
        titulo: `${qtd} venda${qtd !== 1 ? "s" : ""} hoje`,
        valor: fmt(total),
        tone: qtd > 0 ? "success" : "neutral",
        cta_pergunta: "Como estão minhas vendas de hoje comparadas à média?",
      };
    },
  },
  {
    slug: "resumo_mes",
    categoria: "financeiro",
    label: "Resultado do mês",
    descricao: "Receitas menos despesas no mês corrente",
    icone: "BarChart3",
    peso_base: 4,
    fetch: async (supabase, ctx) => {
      const hoje = new Date();
      const ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString();
      let q = supabase
        .from("lancamentos_financeiros")
        .select("tipo, valor")
        .eq("tenant_id", ctx.tenantId)
        .eq("status", "pago")
        .gte("data_pagamento", ini);
      if (ctx.lojaId) q = q.eq("loja_id", ctx.lojaId);
      const { data } = await q;
      const rec = (data || [])
        .filter((l: any) => l.tipo === "receita")
        .reduce((s, l: any) => s + l.valor, 0);
      const des = (data || [])
        .filter((l: any) => l.tipo === "despesa")
        .reduce((s, l: any) => s + l.valor, 0);
      const resultado = rec - des;
      return {
        slug: "resumo_mes",
        categoria: "financeiro",
        label: "Resultado do mês",
        icone: "BarChart3",
        titulo: resultado >= 0 ? "Mês no positivo" : "Mês no negativo",
        valor: fmt(resultado),
        descricao: `Receitas ${fmt(rec)} · Despesas ${fmt(des)}`,
        tone: resultado >= 0 ? "success" : "danger",
        cta_pergunta: "Me mostra o resumo financeiro completo do mês",
      };
    },
  },
  {
    slug: "aniversariantes",
    categoria: "clientes",
    label: "Aniversariantes",
    descricao: "Clientes que fazem aniversário nos próximos 7 dias",
    icone: "Cake",
    peso_base: 3,
    fetch: async (supabase, ctx) => {
      // Simplificado: busca aniversariantes do mês (não temos função pronta)
      const mes = new Date().getMonth() + 1;
      const { data } = await supabase
        .from("clientes")
        .select("nome, data_nascimento")
        .eq("tenant_id", ctx.tenantId)
        .eq("ativo", true)
        .not("data_nascimento", "is", null)
        .limit(200);
      const proximos = (data || []).filter((c: any) => {
        if (!c.data_nascimento) return false;
        const d = new Date(c.data_nascimento);
        return d.getMonth() + 1 === mes;
      });
      if (proximos.length === 0) return null;
      return {
        slug: "aniversariantes",
        categoria: "clientes",
        label: "Aniversariantes",
        icone: "Cake",
        titulo: `${proximos.length} aniversariante${proximos.length > 1 ? "s" : ""} este mês`,
        valor: "Parabenizar",
        tone: "info",
        cta_pergunta: "Quais clientes fazem aniversário este mês?",
      };
    },
  },
  {
    slug: "caixa_aberto",
    categoria: "operacional",
    label: "Caixa aberto",
    descricao: "Saldo do caixa em operação",
    icone: "Wallet",
    peso_base: 4,
    fetch: async (supabase, ctx) => {
      let q = supabase
        .from("caixa_sessoes")
        .select("id, saldo_inicial")
        .eq("tenant_id", ctx.tenantId)
        .eq("status", "aberto");
      if (ctx.lojaId) q = q.eq("loja_id", ctx.lojaId);
      const { data: s } = await q.limit(1).maybeSingle();
      if (!s) return null;
      const { data: movs } = await supabase
        .from("caixa_movimentacoes")
        .select("tipo, valor")
        .eq("sessao_id", s.id);
      const ent = (movs || [])
        .filter((m: any) => m.tipo === "entrada" || m.tipo === "venda")
        .reduce((a, m: any) => a + (m.valor || 0), 0);
      const sai = (movs || [])
        .filter((m: any) => m.tipo === "saida" || m.tipo === "sangria")
        .reduce((a, m: any) => a + (m.valor || 0), 0);
      const saldo = (s.saldo_inicial || 0) + ent - sai;
      return {
        slug: "caixa_aberto",
        categoria: "operacional",
        label: "Caixa aberto",
        icone: "Wallet",
        titulo: "Caixa em operação",
        valor: fmt(saldo),
        tone: "info",
        cta_pergunta: "Me passa o resumo do caixa aberto",
      };
    },
  },
];

export const WIDGET_SLUGS = WIDGETS.map((w) => w.slug);

/**
 * Mapeia toolName -> categoria (para aprendizado passivo).
 * Sempre que uma tool executa, gravamos um lu_eventos_uso com essa categoria.
 */
export const TOOL_TO_CATEGORIA: Record<string, WidgetCategoria> = {
  lancar_despesa: "financeiro",
  lancar_receita: "financeiro",
  listar_contas_pendentes: "financeiro",
  resumo_financeiro_periodo: "financeiro",
  consultar_margem_periodo: "financeiro",
  consultar_vendas_hoje: "vendas",
  consultar_caixa: "operacional",
  consultar_clientes_inativos: "clientes",
  consultar_melhores_clientes: "clientes",
  consultar_estoque_critico: "estoque",
};
