/**
 * VENDY360-DOC — Lu Bot — Instâncias (RPC)
 * Arquivo: src/lib/lubot/instances.functions.ts
 *
 * Server functions para gerenciar números WhatsApp conectados.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const listarInstancias = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Descobre os tenants do usuário (RLS) antes de ler webhook_secret via admin (coluna sensível)
    const { data: members, error: memErr } = await context.supabase
      .from("tenant_members")
      .select("tenant_id")
      .eq("user_id", context.userId);
    if (memErr) throw memErr;
    const tenantIds = (members || []).map((m: any) => m.tenant_id);
    if (tenantIds.length === 0) return [];

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("configuracoes_zapi")
      .select(
        "id, tenant_id, loja_id, instance_id, token, client_token, numero_whatsapp, ia_ativa, modo, is_active, webhook_secret, lojas(nome)",
      )
      .in("tenant_id", tenantIds)
      .order("created_at", { ascending: true });
    if (error) throw error;
    const appUrl = process.env.APP_URL || "";
    return (data || []).map((c: any) => ({
      ...c,
      loja_nome: c.lojas?.nome,
      webhook_url: `${appUrl}/api/public/whatsapp/webhook`,
    }));
  });

export const listarLojasParaZapi = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("lojas")
      .select("id, nome")
      .order("nome", { ascending: true });
    if (error) throw error;
    return data || [];
  });

export const upsertInstanciaZapi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid().optional(),
        loja_id: z.string().uuid().nullable().optional(),
        instance_id: z.string().min(1),
        token: z.string().min(1),
        client_token: z.string().min(1),
        numero_whatsapp: z.string().optional().nullable(),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    // Descobre tenant do usuário
    const { data: members, error: memErr } = await context.supabase
      .from("tenant_members")
      .select("tenant_id")
      .eq("user_id", context.userId)
      .limit(1);
    if (memErr) throw memErr;
    const tenantId = members?.[0]?.tenant_id;
    if (!tenantId) throw new Error("Tenant não encontrado");

    if (data.id) {
      const { error } = await context.supabase
        .from("configuracoes_zapi")
        .update({
          loja_id: data.loja_id ?? null,
          instance_id: data.instance_id,
          token: data.token,
          client_token: data.client_token,
          numero_whatsapp: data.numero_whatsapp ?? null,
        })
        .eq("id", data.id);
      if (error) throw error;
      return { ok: true, id: data.id };
    } else {
      const { data: inserted, error } = await context.supabase
        .from("configuracoes_zapi")
        .insert({
          tenant_id: tenantId,
          loja_id: data.loja_id ?? null,
          instance_id: data.instance_id,
          token: data.token,
          client_token: data.client_token,
          numero_whatsapp: data.numero_whatsapp ?? null,
          ia_ativa: false,
          modo: "ambos",
          is_active: false,
          webhook_secret: crypto.randomUUID(),
        })
        .select("id, webhook_secret")
        .single();
      if (error) throw error;
      return { ok: true, id: inserted.id };
    }
  });

export const excluirInstanciaZapi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("configuracoes_zapi").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const toggleIaInstancia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), ia_ativa: z.boolean() }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("configuracoes_zapi")
      .update({ ia_ativa: data.ia_ativa })
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const atualizarModoInstancia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        modo: z.enum(["vendas", "atendimento", "ambos"]),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("configuracoes_zapi")
      .update({ modo: data.modo })
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const pausarIaConversa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ conversa_id: z.string().uuid(), pausada: z.boolean() }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("lubot_conversas")
      .update({ ia_pausada: data.pausada, status: data.pausada ? "escalado" : "ativo" })
      .eq("id", data.conversa_id);
    if (error) throw error;
    return { ok: true };
  });
