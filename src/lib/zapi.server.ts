/**
 * VENDY360-DOC — Z-API (server)
 * Arquivo: src/lib/zapi.server.ts
 *
 * Integração server-side com Z-API para envio de WhatsApp.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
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
  const res = await fetch(`${baseUrl(c)}${path}`, {
    ...init,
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
  return res.json();
}

export async function sendAdminText(phone: string, message: string) {
  const c = adminCreds();
  return zapiFetch(c, "/send-text", {
    method: "POST",
    body: JSON.stringify({ phone, message }),
  });
}

export async function sendTenantText(
  creds: ZapiCreds,
  phone: string,
  message: string,
) {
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
