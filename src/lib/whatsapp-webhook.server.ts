/**
 * Webhook da Z-API (servidor).
 *
 * A Z-API não envia cabeçalhos personalizados, então o segredo pode vir:
 *  - no caminho da URL:  /api/public/whatsapp/webhook/<segredo>   (recomendado)
 *  - ou no cabeçalho:    x-webhook-secret                          (compatível com o formato antigo)
 *
 * Trata: mensagens recebidas (descadastro/retorno + Lu Bot), status de entrega/leitura
 * das mensagens enviadas e conexão/desconexão do número.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { processarMensagemLuBot } from "@/lib/lubot/process-message.server";
import { getTenantZapiCreds, sendTenantText } from "@/lib/zapi.server";

function secretsMatch(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a, "utf8").digest();
  const hb = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(ha, hb);
}

const resp = (body: string, status = 200) => new Response(body, { status });

export async function handleZapiWebhook(request: Request, pathSecret?: string): Promise<Response> {
  let payload: any;
  try {
    payload = await request.json();
  } catch {
    return resp("invalid json", 400);
  }
  if (!payload || typeof payload !== "object") return resp("invalid payload", 400);

  const headerSecret = request.headers.get("x-webhook-secret") || "";
  const secret = pathSecret || headerSecret;
  if (!secret) return resp("missing secret", 401);

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const cols = "id, tenant_id, loja_id, instance_id, webhook_secret, ia_ativa, modo, is_active";

  let cfg: any = null;
  if (pathSecret) {
    const { data } = await db
      .from("configuracoes_zapi")
      .select(cols)
      .eq("webhook_secret", pathSecret)
      .maybeSingle();
    cfg = data;
  } else {
    const instanceId: string | undefined = payload.instanceId || payload.instance_id;
    if (!instanceId) return resp("ignored", 200);
    const { data } = await db
      .from("configuracoes_zapi")
      .select(cols)
      .eq("instance_id", instanceId)
      .maybeSingle();
    cfg = data;
  }
  if (!cfg || !cfg.is_active || !cfg.webhook_secret || !secretsMatch(cfg.webhook_secret, secret)) {
    return resp("unauthorized", 401);
  }

  const tipo = String(payload.type || "");

  // ── Status de entrega / leitura das mensagens enviadas ──────────────────────
  if (tipo === "MessageStatusCallback" || (payload.status && Array.isArray(payload.ids))) {
    const ids: string[] = (payload.ids || []).map(String);
    if (ids.length) {
      await db.rpc("fn_zapi_status", {
        _instance: cfg.instance_id,
        _ids: ids,
        _status: String(payload.status || ""),
      });
    }
    return resp("ok");
  }

  // ── Conexão do número ───────────────────────────────────────────────────────
  if (tipo === "ConnectedCallback" || tipo === "DisconnectedCallback") {
    const conectado = tipo === "ConnectedCallback";
    await db.rpc("fn_zapi_set_conexao", {
      _instance: cfg.instance_id,
      _conectado: conectado,
      _detalhe: conectado
        ? "Conectado"
        : String(payload.error || payload.message || "Desconectado"),
    });
    return resp("ok");
  }

  // ── Mensagem recebida ───────────────────────────────────────────────────────
  const phone: string | undefined = payload.phone || payload.from;
  const text: string | undefined = payload.text?.message || payload.message?.text || payload.body;
  const fromMe = !!(payload.fromMe ?? payload.from_me);
  const isGroup = !!(payload.isGroup ?? payload.is_group);
  if (fromMe || isGroup || !phone || !text) return resp("ignored");

  const providerMessageId: string | undefined =
    payload.messageId || payload.message_id || payload.id;

  // Idempotência: ignora reentrega da mesma mensagem
  if (providerMessageId) {
    const { error: dupErr } = await db
      .from("lubot_mensagens_recebidas")
      .insert({ provider_message_id: providerMessageId, tenant_id: cfg.tenant_id });
    if (dupErr) return resp("duplicate");
  }

  // Descadastro / retorno: vale mesmo com a IA desligada
  try {
    const { data: opt } = await db.rpc("fn_optout_whatsapp", {
      _instance: cfg.instance_id,
      _phone: phone,
      _texto: text,
    });
    if (opt?.acao) {
      const creds = await getTenantZapiCreds(cfg.tenant_id);
      if (creds) {
        const msg =
          opt.acao === "optout"
            ? "Tudo certo! Você não vai mais receber nossas mensagens promocionais. Se mudar de ideia, é só responder VOLTAR. 💙"
            : "Que bom ter você de volta! Você voltou a receber nossas novidades. 💙";
        await sendTenantText(creds, phone, msg).catch((e) =>
          console.error("[whatsapp-webhook] confirmação opt", e?.message),
        );
      }
      return resp("ok");
    }
  } catch (e) {
    console.error("[whatsapp-webhook] opt-out", e);
  }

  if (!cfg.ia_ativa || !cfg.loja_id) return resp("ai disabled");

  // Achar / criar conversa
  const { data: existente } = await db
    .from("lubot_conversas")
    .select("id")
    .eq("tenant_id", cfg.tenant_id)
    .eq("loja_id", cfg.loja_id)
    .eq("telefone", phone)
    .maybeSingle();

  let conversaId = existente?.id;
  if (!conversaId) {
    const { data: novo, error } = await db
      .from("lubot_conversas")
      .insert({
        tenant_id: cfg.tenant_id,
        loja_id: cfg.loja_id,
        configuracao_id: cfg.id,
        telefone: phone,
        status: "ativo",
        ultima_mensagem_em: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error) {
      console.error("[whatsapp-webhook] criar conversa", error);
      return resp("db error", 500);
    }
    conversaId = novo.id;
  }

  const run = (async () => {
    try {
      const result = await processarMensagemLuBot({
        supabase: supabaseAdmin,
        ctx: {
          tenantId: cfg.tenant_id,
          lojaId: cfg.loja_id as string,
          configuracaoId: cfg.id,
          modo: cfg.modo as any,
        },
        conversaId: conversaId!,
        telefone: phone,
        mensagemUsuario: text,
      });
      if (result.resposta && !("skipped" in result)) {
        const creds = await getTenantZapiCreds(cfg.tenant_id);
        if (creds) await sendTenantText(creds, phone, result.resposta);
      }
    } catch (e) {
      console.error("[whatsapp-webhook] processamento", e);
    }
  })();

  if (typeof (globalThis as any).waitUntil === "function") {
    (globalThis as any).waitUntil(run);
  } else {
    await run;
  }
  return resp("ok");
}

export const WEBHOOK_OPTIONS = () =>
  new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type, x-webhook-secret",
    },
  });
