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
    const { data, error } = await context.supabase
      .from("configuracoes_zapi")
      .select("id, loja_id, instance_id, numero_whatsapp, ia_ativa, modo, is_active, webhook_secret, lojas(nome)")
      .order("created_at", { ascending: true });
    if (error) throw error;
    const appUrl = process.env.APP_URL || "";
    return (data || []).map((c: any) => ({
      ...c,
      loja_nome: c.lojas?.nome,
      webhook_url: `${appUrl}/api/public/whatsapp/webhook?secret=${c.webhook_secret}`,
    }));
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
    z.object({
      id: z.string().uuid(),
      modo: z.enum(["vendas", "atendimento", "ambos"]),
    }).parse(input),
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
