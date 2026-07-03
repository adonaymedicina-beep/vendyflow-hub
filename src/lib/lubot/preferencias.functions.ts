/**
 * VENDY360-DOC — Preferências e Insights da Lu
 * Arquivo: src/lib/lubot/preferencias.functions.ts
 *
 * Server functions para:
 *  - Ler/salvar preferências do usuário (com fallback pro padrão do tenant)
 *  - Registrar eventos de uso (aprendizado passivo)
 *  - Calcular quais insights mostrar ao abrir o chat
 */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import {
  WIDGETS,
  WIDGET_SLUGS,
  type WidgetResult,
  type WidgetCtx,
} from "./widgets-catalog";

// ---------------- Helpers ----------------

async function resolverTenantELoja(supabase: any, userId: string, lojaIdInput: string | null) {
  const { data: membro } = await supabase
    .from("tenant_members")
    .select("tenant_id, role")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  if (!membro?.tenant_id) return null;

  let lojaId = lojaIdInput;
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
  const isAdmin = ["owner", "admin", "dono"].includes(String(membro.role || "").toLowerCase());
  return { tenantId: membro.tenant_id as string, lojaId, isAdmin };
}

// ---------------- Get preferência ----------------

export const getPreferenciaLu = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    const info = await resolverTenantELoja(supabase, userId, null);
    if (!info) return { error: "Tenant não encontrado" };

    // busca override do usuário + padrão do tenant
    const { data: rows } = await supabase
      .from("lu_preferencias")
      .select("*")
      .eq("tenant_id", info.tenantId);

    const pessoal = (rows || []).find((r: any) => r.user_id === userId) || null;
    const defaultTenant = (rows || []).find((r: any) => r.user_id === null) || null;

    const efetiva = pessoal || defaultTenant || {
      modo: "auto",
      widgets_ativos: [],
      widgets_ocultos: [],
    };

    return {
      pessoal,
      default_tenant: defaultTenant,
      efetiva: {
        modo: efetiva.modo,
        widgets_ativos: efetiva.widgets_ativos || [],
        widgets_ocultos: efetiva.widgets_ocultos || [],
      },
      is_admin: info.isAdmin,
      catalogo: WIDGETS.map((w) => ({
        slug: w.slug,
        categoria: w.categoria,
        label: w.label,
        descricao: w.descricao,
        icone: w.icone,
      })),
    };
  });

// ---------------- Salvar preferência ----------------

const SavePrefSchema = z.object({
  escopo: z.enum(["pessoal", "tenant"]).default("pessoal"),
  modo: z.enum(["auto", "manual"]),
  widgets_ativos: z.array(z.string()).default([]),
  widgets_ocultos: z.array(z.string()).default([]),
});

export const salvarPreferenciaLu = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SavePrefSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    const info = await resolverTenantELoja(supabase, userId, null);
    if (!info) return { error: "Tenant não encontrado" };

    if (data.escopo === "tenant" && !info.isAdmin) {
      return { error: "Só o dono/admin da loja pode alterar o padrão." };
    }

    const validos = data.widgets_ativos.filter((s) => WIDGET_SLUGS.includes(s));
    const ocultos = data.widgets_ocultos.filter((s) => WIDGET_SLUGS.includes(s));
    const userField = data.escopo === "tenant" ? null : userId;

    // upsert manual (unique é composta com COALESCE)
    const { data: existente } = await supabase
      .from("lu_preferencias")
      .select("id")
      .eq("tenant_id", info.tenantId)
      .is("user_id", userField === null ? true : (false as any))
      .maybeSingle()
      // fallback: filtro alternativo abaixo se o .is bugar
      ;

    let row: any = existente;
    if (!row) {
      const { data: alt } = await supabase
        .from("lu_preferencias")
        .select("id")
        .eq("tenant_id", info.tenantId)
        .filter("user_id", userField ? "eq" : "is", userField ?? null)
        .maybeSingle();
      row = alt;
    }

    if (row?.id) {
      const { error } = await supabase
        .from("lu_preferencias")
        .update({ modo: data.modo, widgets_ativos: validos, widgets_ocultos: ocultos })
        .eq("id", row.id);
      if (error) return { error: error.message };
    } else {
      const { error } = await supabase.from("lu_preferencias").insert({
        tenant_id: info.tenantId,
        user_id: userField,
        modo: data.modo,
        widgets_ativos: validos,
        widgets_ocultos: ocultos,
      });
      if (error) return { error: error.message };
    }

    return { ok: true };
  });

// ---------------- Registrar evento ----------------

const EventoSchema = z.object({
  tipo: z.enum(["pergunta", "tool_call", "card_clicado", "card_dispensado"]),
  categoria: z.string().min(2).max(40),
  payload: z.record(z.any()).optional(),
});

export const registrarEventoLu = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => EventoSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    const info = await resolverTenantELoja(supabase, userId, null);
    if (!info) return { error: "Tenant não encontrado" };

    // Se for card_dispensado, adicionamos à lista de ocultos pessoais
    if (data.tipo === "card_dispensado") {
      // pega prefs pessoal
      const { data: pref } = await supabase
        .from("lu_preferencias")
        .select("id, widgets_ocultos")
        .eq("tenant_id", info.tenantId)
        .eq("user_id", userId)
        .maybeSingle();
      const atual: string[] = (pref?.widgets_ocultos as string[]) || [];
      const novoSlug = data.payload?.slug;
      if (novoSlug && !atual.includes(novoSlug)) {
        const novos = [...atual, novoSlug];
        if (pref?.id) {
          await supabase.from("lu_preferencias").update({ widgets_ocultos: novos }).eq("id", pref.id);
        } else {
          await supabase.from("lu_preferencias").insert({
            tenant_id: info.tenantId,
            user_id: userId,
            modo: "auto",
            widgets_ativos: [],
            widgets_ocultos: novos,
          });
        }
      }
    }

    await supabase.from("lu_eventos_uso").insert({
      tenant_id: info.tenantId,
      user_id: userId,
      tipo: data.tipo,
      categoria: data.categoria,
      payload: data.payload || null,
    });
    return { ok: true };
  });

// ---------------- Insights (cards iniciais) ----------------

const InsightsSchema = z.object({
  loja_id: z.string().uuid().nullable().optional(),
  limite: z.number().int().min(1).max(6).default(3),
});

export const getInsightsLu = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => InsightsSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    const info = await resolverTenantELoja(supabase, userId, data.loja_id ?? null);
    if (!info) return { insights: [] as WidgetResult[] };

    // Preferência efetiva (pessoal > tenant > padrão)
    const { data: rows } = await supabase
      .from("lu_preferencias")
      .select("modo, widgets_ativos, widgets_ocultos, user_id")
      .eq("tenant_id", info.tenantId);
    const pessoal = (rows || []).find((r: any) => r.user_id === userId);
    const def = (rows || []).find((r: any) => r.user_id === null);
    const pref = pessoal || def || { modo: "auto", widgets_ativos: [], widgets_ocultos: [] };

    let candidatos = WIDGETS.slice();
    const ocultos: string[] = pref.widgets_ocultos || [];
    candidatos = candidatos.filter((w) => !ocultos.includes(w.slug));

    if (pref.modo === "manual") {
      const ativos: string[] = pref.widgets_ativos || [];
      candidatos = candidatos.filter((w) => ativos.includes(w.slug));
    } else {
      // auto: pontuar com base nos últimos 30 dias
      const desde = new Date(Date.now() - 30 * 86400000).toISOString();
      const { data: eventos } = await supabase
        .from("lu_eventos_uso")
        .select("tipo, categoria")
        .eq("user_id", userId)
        .eq("tenant_id", info.tenantId)
        .gte("created_at", desde);
      const scores: Record<string, number> = {};
      for (const e of eventos || []) {
        const cat = (e as any).categoria as string;
        const t = (e as any).tipo as string;
        const inc = t === "card_clicado" ? 3 : t === "card_dispensado" ? -5 : t === "pergunta" ? 2 : 1;
        scores[cat] = (scores[cat] || 0) + inc;
      }
      candidatos = candidatos
        .map((w) => ({ w, score: (scores[w.categoria] || 0) + w.peso_base }))
        .sort((a, b) => b.score - a.score)
        .map((x) => x.w);
    }

    const ctx: WidgetCtx = { tenantId: info.tenantId, lojaId: info.lojaId, userId };
    const alvos = candidatos.slice(0, Math.max(data.limite * 2, 4)); // roda extras pra compensar nulls
    const results = await Promise.allSettled(
      alvos.map((w) =>
        Promise.race([
          w.fetch(supabase, ctx),
          new Promise<null>((res) => setTimeout(() => res(null), 4000)),
        ]),
      ),
    );
    const insights: WidgetResult[] = [];
    for (const r of results) {
      if (r.status === "fulfilled" && r.value) insights.push(r.value);
      if (insights.length >= data.limite) break;
    }
    return { insights };
  });
