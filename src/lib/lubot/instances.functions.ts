/**
 * VENDY360-DOC — Lu Bot — Instâncias (RPC)
 * Arquivo: src/lib/lubot/instances.functions.ts
 *
 * Server functions para gerenciar números WhatsApp conectados.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Supabase).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/** Tenant do usuário + se ele é administrador (só admin mexe em credenciais). */
async function tenantDoUsuario(context: any, exigirAdmin: boolean) {
  const { data: members, error } = await context.supabase
    .from("tenant_members")
    .select("tenant_id")
    .eq("user_id", context.userId)
    .limit(1);
  if (error) throw error;
  const tenantId = members?.[0]?.tenant_id as string | undefined;
  if (!tenantId) throw new Error("Tenant não encontrado");
  const { data: ehAdmin } = await context.supabase.rpc("lu_is_tenant_admin", {
    _tenant: tenantId,
  });
  if (exigirAdmin && !ehAdmin) throw new Error("Apenas administradores podem alterar o WhatsApp");
  return { tenantId, ehAdmin: !!ehAdmin };
}

const mascara = (v?: string | null) => (v ? `••••${String(v).slice(-4)}` : "");

export const listarInstancias = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { tenantId, ehAdmin } = await tenantDoUsuario(context, false);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Tabela é fechada para o navegador: leitura só pelo servidor, e credenciais nunca saem completas.
    const { data, error } = await supabaseAdmin
      .from("configuracoes_zapi")
      .select(
        "id, tenant_id, loja_id, instance_id, numero_whatsapp, ia_ativa, modo, is_active, conectado, status_checado_em, status_detalhe, webhook_secret, lojas(nome)",
      )
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    let creds: any[] = [];
    if (ehAdmin) {
      const r = await (supabaseAdmin as any).rpc("fn_zapi_credenciais", { _tenant: tenantId });
      creds = r.data || [];
    }
    const appUrl = (process.env.APP_URL || "https://vendy360.com.br").replace(/\/$/, "");
    return (data || []).map((c: any) => {
      const cr = creds.find((x) => x.id === c.id);
      const { webhook_secret, lojas, ...resto } = c;
      return {
        ...resto,
        loja_nome: lojas?.nome,
        token_mascarado: mascara(cr?.token),
        client_token_mascarado: mascara(cr?.client_token),
        // O segredo vai na URL porque a Z-API não envia cabeçalhos personalizados.
        webhook_url: ehAdmin ? `${appUrl}/api/public/whatsapp/webhook/${webhook_secret}` : null,
      };
    });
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
        instance_id: z.string().min(1).max(120),
        // Em edição, token em branco = manter o atual.
        token: z.string().max(300).optional(),
        client_token: z.string().max(300).optional(),
        numero_whatsapp: z.string().optional().nullable(),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const { tenantId } = await tenantDoUsuario(context, true);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const instance = data.instance_id.trim();

    if (data.loja_id) {
      const { data: loja } = await supabaseAdmin
        .from("lojas")
        .select("id")
        .eq("id", data.loja_id)
        .eq("tenant_id", tenantId)
        .maybeSingle();
      if (!loja) throw new Error("Loja inválida");
    }

    if (data.id) {
      const upd: Record<string, unknown> = {
        loja_id: data.loja_id ?? null,
        instance_id: instance,
        numero_whatsapp: data.numero_whatsapp ?? null,
        conectado: null,
        status_checado_em: null,
      };
      if (data.token?.trim()) upd.token = data.token.trim();
      if (data.client_token?.trim()) upd.client_token = data.client_token.trim();
      const { data: row, error } = await supabaseAdmin
        .from("configuracoes_zapi")
        .update(upd as any)
        .eq("id", data.id)
        .eq("tenant_id", tenantId)
        .select("id")
        .maybeSingle();
      if (error)
        throw new Error(
          error.code === "23505" ? "Esta instância já está cadastrada" : error.message,
        );
      if (!row) throw new Error("Instância não encontrada");
      return { ok: true, id: data.id };
    }

    if (!data.token?.trim() || !data.client_token?.trim()) {
      throw new Error("Informe o token e o client-token da Z-API");
    }
    const { data: inserted, error } = await supabaseAdmin
      .from("configuracoes_zapi")
      .insert({
        tenant_id: tenantId,
        loja_id: data.loja_id ?? null,
        instance_id: instance,
        token: data.token.trim(),
        client_token: data.client_token.trim(),
        numero_whatsapp: data.numero_whatsapp ?? null,
        ia_ativa: false,
        modo: "ambos",
        is_active: true,
        webhook_secret: crypto.randomUUID(),
      } as any)
      .select("id")
      .single();
    if (error)
      throw new Error(error.code === "23505" ? "Esta instância já está cadastrada" : error.message);
    return { ok: true, id: inserted.id };
  });

export const excluirInstanciaZapi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { tenantId } = await tenantDoUsuario(context, true);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("configuracoes_zapi")
      .delete()
      .eq("id", data.id)
      .eq("tenant_id", tenantId);
    if (error) throw error;
    return { ok: true };
  });

export const toggleIaInstancia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), ia_ativa: z.boolean() }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { tenantId } = await tenantDoUsuario(context, true);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("configuracoes_zapi")
      .update({ ia_ativa: data.ia_ativa })
      .eq("id", data.id)
      .eq("tenant_id", tenantId);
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
    const { tenantId } = await tenantDoUsuario(context, true);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("configuracoes_zapi")
      .update({ modo: data.modo })
      .eq("id", data.id)
      .eq("tenant_id", tenantId);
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
