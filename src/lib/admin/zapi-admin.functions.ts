/**
 * VENDY360-DOC — Admin · Z-API (server functions)
 * Arquivo: src/lib/admin/zapi-admin.functions.ts
 *
 * Server functions usadas apenas pelo painel /admin para o super admin
 * configurar a instância Z-API de cada tenant (modelo "white label manual":
 * a equipe cria a instância na Z-API e cola os tokens aqui; o lojista só
 * escaneia o QR Code via AnyDesk/painel da Z-API).
 *
 * Todas as fns validam is_platform_admin() antes de qualquer operação.
 */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Forbidden: platform admin only");
}

/** Lista todos os tenants com a config Z-API existente (se houver). */
export const listarTenantsZapi = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: tenants, error: tErr } = await supabaseAdmin
      .from("tenants")
      .select("id, nome_empresa, slug, plano, status")
      .order("nome_empresa", { ascending: true });
    if (tErr) throw tErr;

    const ids = (tenants || []).map((t: any) => t.id);
    if (ids.length === 0) return [];

    const { data: configs } = await supabaseAdmin
      .from("configuracoes_zapi")
      .select("id, tenant_id, loja_id, instance_id, numero_whatsapp, is_active, ia_ativa, modo, updated_at")
      .in("tenant_id", ids);

    const byTenant = new Map<string, any>();
    (configs || []).forEach((c: any) => byTenant.set(c.tenant_id, c));

    return (tenants || []).map((t: any) => ({
      ...t,
      zapi: byTenant.get(t.id) || null,
    }));
  });

/** Lista lojas de um tenant (para o admin escolher onde vincular a instância). */
export const listarLojasDoTenant = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ tenant_id: z.string().uuid() }).parse(i))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: lojas, error } = await supabaseAdmin
      .from("lojas")
      .select("id, nome")
      .eq("tenant_id", data.tenant_id)
      .order("nome");
    if (error) throw error;
    return lojas || [];
  });

/** Cria ou atualiza a configuração Z-API de um tenant. */
export const salvarZapiTenant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({
        tenant_id: z.string().uuid(),
        loja_id: z.string().uuid(),
        instance_id: z.string().min(3),
        token: z.string().min(10),
        client_token: z.string().min(5),
        numero_whatsapp: z.string().optional().nullable(),
        modo: z.enum(["vendas", "atendimento", "ambos"]).default("ambos"),
        ia_ativa: z.boolean().default(true),
        is_active: z.boolean().default(true),
      })
      .parse(i),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Gate de plano: WhatsApp/Z-API só está disponível em Profissional e Empresarial.
    const { data: tenant, error: tErr } = await supabaseAdmin
      .from("tenants")
      .select("plano, nome_empresa")
      .eq("id", data.tenant_id)
      .maybeSingle();
    if (tErr) throw tErr;
    if (!tenant) throw new Error("Tenant não encontrado");
    const planosLiberados = ["profissional", "empresarial"];
    if (!planosLiberados.includes((tenant.plano || "").toLowerCase())) {
      throw new Error(
        `Plano "${tenant.plano || "—"}" não cobre WhatsApp/Z-API. Faça upgrade para Profissional ou Empresarial antes de configurar a instância.`,
      );
    }

    // 1 instância por tenant: upsert pelo tenant_id (procura existente)
    const { data: existing } = await supabaseAdmin
      .from("configuracoes_zapi")
      .select("id")
      .eq("tenant_id", data.tenant_id)
      .maybeSingle();

    const payload = {
      tenant_id: data.tenant_id,
      loja_id: data.loja_id,
      instance_id: data.instance_id,
      token: data.token,
      client_token: data.client_token,
      numero_whatsapp: data.numero_whatsapp || null,
      modo: data.modo,
      ia_ativa: data.ia_ativa,
      is_active: data.is_active,
    };

    if (existing) {
      const { error } = await supabaseAdmin
        .from("configuracoes_zapi")
        .update(payload)
        .eq("id", existing.id);
      if (error) throw error;
      return { id: existing.id, updated: true };
    }
    const { data: ins, error } = await supabaseAdmin
      .from("configuracoes_zapi")
      .insert(payload)
      .select("id")
      .single();
    if (error) throw error;
    return { id: ins.id, created: true };
  });

/** Remove a configuração Z-API de um tenant. */
export const removerZapiTenant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("configuracoes_zapi")
      .delete()
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

/** Testa a conexão chamando /status da Z-API com as credenciais salvas. */
export const testarStatusZapi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: cfg, error } = await supabaseAdmin
      .from("configuracoes_zapi")
      .select("instance_id, token, client_token")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw error;
    if (!cfg) throw new Error("Configuração não encontrada");

    try {
      const res = await fetch(
        `https://api.z-api.io/instances/${cfg.instance_id}/token/${cfg.token}/status`,
        { headers: { "Client-Token": cfg.client_token || "" } },
      );
      const body = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, body };
    } catch (e: any) {
      return { ok: false, status: 0, body: { error: e?.message || "fetch failed" } };
    }
  });
