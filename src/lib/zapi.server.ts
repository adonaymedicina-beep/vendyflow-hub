/**
 * VENDY360-DOC — Z-API (server)
 * Arquivo: src/lib/zapi.server.ts
 *
 * Integração server-side com Z-API para envio de WhatsApp.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Supabase).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

// Z-API wrapper (server-only). Lê env DENTRO das funções, nunca em module scope.
// Auditoria: cada chamada deve gerar registro em zapi_logs (a ser implementado na fase de operação).

interface ZapiCreds {
  instanceId: string;
  token: string;
  clientToken: string;
}

function adminCreds(): ZapiCreds {
  const instanceId = process.env.ADMIN_ZAPI_INSTANCE_ID;
  const token = process.env.ADMIN_ZAPI_TOKEN;
  const clientToken = process.env.ADMIN_ZAPI_CLIENT_TOKEN;
  if (!instanceId || !token || !clientToken) {
    throw new Error("Z-API admin não configurado");
  }
  return { instanceId, token, clientToken };
}

function baseUrl(c: ZapiCreds) {
  return `https://api.z-api.io/instances/${c.instanceId}/token/${c.token}`;
}

async function zapiFetch(c: ZapiCreds, path: string, init?: RequestInit) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(`${baseUrl(c)}${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        "Client-Token": c.clientToken,
        ...(init?.headers || {}),
      },
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Z-API ${res.status}: ${text.slice(0, 200)}`);
    }
    return await res.json();
  } catch (e: any) {
    if (e?.name === "AbortError") throw new Error("Z-API: tempo esgotado");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Credenciais Z-API do tenant, descriptografadas (token fica cifrado no banco e o
 * navegador nunca lê a tabela). Só servidor. Retorna null se não houver instância ativa.
 */
export async function getTenantZapiCreds(
  tenantId: string,
): Promise<(ZapiCreds & { configId: string; conectado: boolean | null; iaAtiva: boolean }) | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).rpc("fn_zapi_credenciais", {
    _tenant: tenantId,
  });
  if (error) throw new Error("Falha ao ler credenciais Z-API");
  const row = ((data as any[]) || []).find((r) => r.is_active && r.token);
  if (!row) return null;
  return {
    configId: row.id,
    instanceId: row.instance_id,
    token: row.token,
    clientToken: row.client_token || "",
    conectado: row.conectado,
    iaAtiva: !!row.ia_ativa,
  };
}

export async function sendAdminText(phone: string, message: string) {
  const c = adminCreds();
  return zapiFetch(c, "/send-text", {
    method: "POST",
    body: JSON.stringify({ phone, message }),
  });
}

export async function sendTenantText(creds: ZapiCreds, phone: string, message: string) {
  return zapiFetch(creds, "/send-text", {
    method: "POST",
    body: JSON.stringify({ phone, message }),
  });
}

export async function getInstanceStatus(creds: ZapiCreds) {
  return zapiFetch(creds, "/status");
}

export async function getQrCode(creds: ZapiCreds) {
  return zapiFetch(creds, "/qr-code/image");
}

export type { ZapiCreds };
