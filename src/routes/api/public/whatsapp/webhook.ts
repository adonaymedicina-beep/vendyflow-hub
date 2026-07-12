/**
 * VENDY360-DOC — Webhook WhatsApp
 * Arquivo: src/routes/api/public/whatsapp/webhook.ts
 *
 * Recebe mensagens do WhatsApp (Z-API) e encaminha para o Lu Bot.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "node:crypto";
import { processarMensagemLuBot } from "@/lib/lubot/process-message.server";
import { sendTenantText } from "@/lib/zapi.server";

// Compara dois segredos em tempo constante. Usa SHA-256 para normalizar
// tamanhos (evita vazamento por diferença de comprimento) e timingSafeEqual
// para eliminar early-return byte a byte.
function secretsMatch(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a, "utf8").digest();
  const hb = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(ha, hb);
}

export const Route = createFileRoute("/api/public/whatsapp/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // SEC-06: secret deve vir SOMENTE via header (query string vaza em logs/referrers)
        const secret = request.headers.get("x-webhook-secret") || "";

        let payload: any;
        try {
          payload = await request.json();
        } catch {
          return new Response("invalid json", { status: 400 });
        }

        // Z-API envia diferentes formatos. Suportar message_received e device-status.
        const instanceId: string | undefined =
          payload.instanceId || payload.instance_id || payload.connectedPhone;
        const phone: string | undefined = payload.phone || payload.from;
        const text: string | undefined =
          payload.text?.message || payload.message?.text || payload.body;
        const fromMe: boolean = !!(payload.fromMe ?? payload.from_me);

        const providerMessageId: string | undefined =
          payload.messageId || payload.message_id || payload.id;

        // Ignora mensagens nossas, status updates e mensagens sem texto
        if (fromMe || !instanceId || !phone || !text) {
          return new Response("ignored", { status: 200 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: cfg } = await supabaseAdmin
          .from("configuracoes_zapi")
          .select(
            "id, tenant_id, loja_id, instance_id, token, client_token, webhook_secret, ia_ativa, modo, is_active",
          )
          .eq("instance_id", instanceId)
          .maybeSingle();

        if (!cfg || !cfg.is_active) return new Response("instance not found", { status: 404 });
        if (!cfg.webhook_secret || !secretsMatch(cfg.webhook_secret, secret)) {
          return new Response("invalid secret", { status: 401 });
        }
        if (!cfg.ia_ativa || !cfg.loja_id) {
          return new Response("ai disabled", { status: 200 });
        }

        // Idempotência: ignora reentrega da mesma mensagem
        if (providerMessageId) {
          const { error: dupErr } = await supabaseAdmin
            .from("lubot_mensagens_recebidas")
            .insert({ provider_message_id: providerMessageId, tenant_id: cfg.tenant_id });
          if (dupErr) {
            // 23505 = unique_violation → já processada
            return new Response("duplicate", { status: 200 });
          }
        }

        // Achar / criar conversa
        const { data: existente } = await supabaseAdmin
          .from("lubot_conversas")
          .select("id")
          .eq("tenant_id", cfg.tenant_id)
          .eq("loja_id", cfg.loja_id)
          .eq("telefone", phone)
          .maybeSingle();

        let conversaId = existente?.id;
        if (!conversaId) {
          const { data: novo, error } = await supabaseAdmin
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
            return new Response("db error", { status: 500 });
          }
          conversaId = novo.id;
        }

        // Processa IA em background (resposta rápida ao Z-API)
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
              await sendTenantText(
                {
                  instanceId: cfg.instance_id,
                  token: cfg.token,
                  clientToken: cfg.client_token || "",
                },
                phone,
                result.resposta,
              );
            }
          } catch (e) {
            console.error("[whatsapp-webhook] processamento", e);
          }
        })();

        // @ts-expect-error waitUntil disponível em Workers, não no tipo global padrão
        if (typeof (globalThis as any).waitUntil === "function") {
          (globalThis as any).waitUntil(run);
        } else {
          await run;
        }

        return new Response("ok", { status: 200 });
      },
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "content-type",
          },
        }),
    },
  },
});
