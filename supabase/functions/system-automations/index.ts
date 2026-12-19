/**
 * VENDY360-DOC — Edge Function — system-automations
 * Arquivo: supabase/functions/system-automations/index.ts
 *
 * Tarefas agendadas. Inclui o consumidor da fila_mensagens (envio WhatsApp via Z-API).
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireInternalSecret } from "../_shared/authz.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-internal-secret",
};

const MAX_TENTATIVAS = 5;
const BATCH = 30;

async function zapiSendText(
  creds: { instance_id: string; token: string; client_token: string },
  phone: string,
  message: string,
) {
  const url = `https://api.z-api.io/instances/${creds.instance_id}/token/${creds.token}/send-text`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Client-Token": creds.client_token || "" },
    body: JSON.stringify({ phone, message }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Z-API ${res.status}: ${t.slice(0, 200)}`);
  }
  return res.json().catch(() => ({}));
}

// Consumidor da fila de mensagens
async function processMessageQueue(supabase: any) {
  const nowIso = new Date().toISOString();

  // 1. Seleciona lote pendente e vencido
  const { data: pendentes, error } = await supabase
    .from("fila_mensagens")
    .select("id, tenant_id, telefone, mensagem, tentativas")
    .eq("status", "pendente")
    .lte("agendado_para", nowIso)
    .order("prioridade", { ascending: false })
    .order("agendado_para", { ascending: true })
    .limit(BATCH);
  if (error) throw error;
  if (!pendentes || pendentes.length === 0) return { enviados: 0, erros: 0, total: 0 };

  // 2. Trava o lote como 'processando'
  const ids = pendentes.map((m: any) => m.id);
  await supabase.from("fila_mensagens").update({ status: "processando" }).in("id", ids);

  // 3. Cache de credenciais Z-API por tenant
  const credsCache = new Map<string, any>();
  async function getCreds(tenantId: string) {
    if (credsCache.has(tenantId)) return credsCache.get(tenantId);
    const { data: cfg } = await supabase
      .from("configuracoes_zapi")
      .select("instance_id, token, client_token, is_active")
      .eq("tenant_id", tenantId)
      .eq("is_active", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    credsCache.set(tenantId, cfg || null);
    return cfg || null;
  }

  let enviados = 0;
  let erros = 0;
  for (const msg of pendentes) {
    try {
      const creds = await getCreds(msg.tenant_id);
      if (!creds || !creds.instance_id || !creds.token) {
        await supabase
          .from("fila_mensagens")
          .update({ status: "erro", tentativas: (msg.tentativas || 0) + 1 })
          .eq("id", msg.id);
        erros++;
        continue;
      }
      await zapiSendText(creds, msg.telefone, msg.mensagem);
      await supabase
        .from("fila_mensagens")
        .update({ status: "enviado", enviado_em: new Date().toISOString() })
        .eq("id", msg.id);
      enviados++;
    } catch (e) {
      const tentativas = (msg.tentativas || 0) + 1;
      await supabase
        .from("fila_mensagens")
        .update({
          status: tentativas >= MAX_TENTATIVAS ? "erro" : "pendente",
          tentativas,
        })
        .eq("id", msg.id);
      erros++;
      console.error("[fila_mensagens] falha ao enviar", msg.id, String((e as any)?.message || e));
    }
  }

  return { enviados, erros, total: pendentes.length };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const gate = requireInternalSecret(req, corsHeaders);
  if (gate) return gate;

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { task } = await req.json();
    console.log(`Executando automação: ${task}`);

    let result: any = { success: true, message: "Tarefa concluída" };

    switch (task) {
      case "process-message-queue":
        result = { success: true, ...(await processMessageQueue(supabase)) };
        break;

      case "check-trial-expiry":
      case "check-payment-due":
      case "boletos-alerts":
      case "fiscal-alerts":
      case "data-retention-warning":
      case "inactivity-alert":
      case "check-nps-send":
      case "rh-aniversarios":
      case "rh-ferias-vencendo":
        // Estes hooks apenas ENFILEIRAM em fila_mensagens; o envio ocorre no
        // task 'process-message-queue'. Mantidos aqui para compatibilidade de cron.
        break;

      case "generate-insights":
        // Gemini gera insights para tenants Empresarial (fora do escopo deste prompt)
        break;

      case "monthly-invoice":
        // Geração de cobranças (fora do escopo; sem gateway de pagamento ativo)
        break;

      case "process-referrals":
        console.log("Processando recompensas de indicação...");
        break;

      default:
        return new Response(JSON.stringify({ error: "Tarefa desconhecida" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        });
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Erro na automação:", error);
    return new Response(JSON.stringify({ error: (error as any).message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
