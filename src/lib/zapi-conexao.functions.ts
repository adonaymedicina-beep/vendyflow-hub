/**
 * Conexão do WhatsApp (Z-API): status ao vivo e QR code para o lojista.
 * Só administradores; as credenciais nunca saem do servidor.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function tenantAdmin(context: any) {
  const { data: members, error } = await context.supabase
    .from("tenant_members")
    .select("tenant_id")
    .eq("user_id", context.userId)
    .limit(1);
  if (error) throw error;
  const tenantId = members?.[0]?.tenant_id as string | undefined;
  if (!tenantId) throw new Error("Tenant não encontrado");
  const { data: ok } = await context.supabase.rpc("lu_is_tenant_admin", { _tenant: tenantId });
  if (!ok) throw new Error("Apenas administradores podem gerenciar o WhatsApp");
  return tenantId;
}

/** Consulta a Z-API agora e grava o resultado. */
export const verificarConexaoWhatsapp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const tenantId = await tenantAdmin(context);
    const { getTenantZapiCreds, getInstanceStatus } = await import("@/lib/zapi.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const creds = await getTenantZapiCreds(tenantId);
    if (!creds) return { configurado: false as const };
    try {
      const st: any = await getInstanceStatus(creds);
      const conectado = st?.connected === true;
      const detalhe = conectado ? "Conectado" : String(st?.error || "WhatsApp desconectado");
      await (supabaseAdmin as any).rpc("fn_zapi_set_conexao", {
        _instance: creds.instanceId,
        _conectado: conectado,
        _detalhe: detalhe,
      });
      return { configurado: true as const, conectado, detalhe };
    } catch (e: any) {
      const msg = String(e?.message || e);
      const recusada = /Z-API (401|403|404)/.test(msg);
      if (recusada) {
        await (supabaseAdmin as any).rpc("fn_zapi_set_conexao", {
          _instance: creds.instanceId,
          _conectado: false,
          _detalhe: "Credenciais recusadas pela Z-API",
        });
      }
      return {
        configurado: true as const,
        conectado: false,
        detalhe: recusada
          ? "Credenciais recusadas pela Z-API: confira Instance ID, Token e Client-Token"
          : "Não consegui falar com a Z-API agora. Tente de novo em instantes.",
      };
    }
  });

/** Gera o QR code para conectar o número (se já estiver conectado, avisa). */
export const gerarQrCodeWhatsapp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const tenantId = await tenantAdmin(context);
    const { getTenantZapiCreds, getInstanceStatus, getQrCode } = await import("@/lib/zapi.server");
    const creds = await getTenantZapiCreds(tenantId);
    if (!creds) return { ok: false as const, motivo: "Cadastre a instância Z-API primeiro." };
    try {
      const st: any = await getInstanceStatus(creds).catch(() => null);
      if (st?.connected === true) return { ok: true as const, conectado: true as const };
      const r: any = await getQrCode(creds);
      const raw: string | undefined = typeof r === "string" ? r : r?.value || r?.qrcode || r?.image;
      if (!raw) return { ok: false as const, motivo: "A Z-API não devolveu um QR code agora." };
      const imagem = raw.startsWith("data:") ? raw : `data:image/png;base64,${raw}`;
      return { ok: true as const, conectado: false as const, imagem };
    } catch (e: any) {
      return {
        ok: false as const,
        motivo: /Z-API (401|403|404)/.test(String(e?.message))
          ? "Credenciais recusadas pela Z-API."
          : "Não consegui gerar o QR code agora. Tente de novo.",
      };
    }
  });
