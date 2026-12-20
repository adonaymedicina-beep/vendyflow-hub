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

type Creds = { instance_id: string; token: string; client_token: string };

class ZapiError extends Error {
  status: number;
  constructor(status: number, msg: string) {
    super(msg);
    this.status = status;
  }
}

async function zapiCall(creds: Creds, path: string, init?: RequestInit) {
  const url = `https://api.z-api.io/instances/${creds.instance_id}/token/${creds.token}${path}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(url, {
      ...init,
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "Client-Token": creds.client_token || "" },
    });
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      throw new ZapiError(res.status, `Z-API ${res.status}: ${t.slice(0, 200)}`);
    }
    return await res.json().catch(() => ({}));
  } catch (e) {
    if ((e as any)?.name === "AbortError") throw new ZapiError(0, "Z-API: tempo esgotado");
    if (e instanceof ZapiError) throw e;
    throw new ZapiError(0, `Z-API: ${String((e as any)?.message || e).slice(0, 200)}`);
  } finally {
    clearTimeout(timer);
  }
}

const zapiSendText = (creds: Creds, phone: string, message: string) =>
  zapiCall(creds, "/send-text", {
    method: "POST",
    body: JSON.stringify({ phone, message, delayTyping: 2 }),
  });

// Confere conexão do número e grava o resultado. Retorna true/false, ou null se não deu para saber.
async function conferirConexao(supabase: any, creds: Creds): Promise<boolean | null> {
  try {
    const st = await zapiCall(creds, "/status");
    const ok = st?.connected === true;
    await supabase.rpc("fn_zapi_set_conexao", {
      _instance: creds.instance_id,
      _conectado: ok,
      _detalhe: ok ? "Conectado" : String(st?.error || "WhatsApp desconectado"),
    });
    return ok;
  } catch (e) {
    if (e instanceof ZapiError && [401, 403, 404].includes(e.status)) {
      await supabase.rpc("fn_zapi_set_conexao", {
        _instance: creds.instance_id,
        _conectado: false,
        _detalhe: "Credenciais recusadas pela Z-API (confira Instance ID, Token e Client-Token)",
      });
      return false;
    }
    return null; // falha momentânea: não muda o estado
  }
}

// Confere todas as instâncias ativas (roda a cada 10 min)
async function checkZapiStatus(supabase: any) {
  const { data } = await supabase.rpc("fn_zapi_credenciais", {});
  let ok = 0;
  let off = 0;
  for (const c of (data || []).filter((x: any) => x.is_active && x.token)) {
    const r = await conferirConexao(supabase, c);
    if (r === true) ok++;
    else if (r === false) off++;
  }
  return { conectadas: ok, desconectadas: off };
}

const liberar = (supabase: any, ids: string[], erro?: string) =>
  supabase
    .from("fila_mensagens")
    .update({ status: "pendente", processando_em: null, ...(erro ? { erro } : {}) })
    .in("id", ids);

// Consumidor da fila de mensagens
async function processMessageQueue(supabase: any) {
  // 1. Reserva o lote de forma atômica (sem envio duplicado; já respeita pausa, horário e conexão)
  const { data: lote, error } = await supabase.rpc("fn_fila_claim", { _limit: BATCH });
  if (error) throw error;
  if (!lote || lote.length === 0) return { enviados: 0, erros: 0, total: 0 };

  const diaBrt = new Date(Date.now() - 3 * 3600 * 1000);
  diaBrt.setUTCHours(0, 0, 0, 0);
  const diaIso = new Date(diaBrt.getTime() + 3 * 3600 * 1000).toISOString();

  const porTenant = new Map<string, any[]>();
  for (const m of lote) porTenant.set(m.tenant_id, [...(porTenant.get(m.tenant_id) || []), m]);

  let enviados = 0;
  let erros = 0;
  let adiadas = 0;
  const inicioRun = Date.now();

  for (const [tenantId, msgs] of porTenant) {
    const ids = msgs.map((m: any) => m.id);
    const { data: t } = await supabase
      .from("tenants")
      .select("settings")
      .eq("id", tenantId)
      .maybeSingle();
    const r = (t?.settings as any)?.envio ?? {};
    const limite = Number(r.limite_dia ?? 200);
    const imin = Number(r.intervalo_min ?? 30);
    const imax = Number(r.intervalo_max ?? 60);

    const { data: cs } = await supabase.rpc("fn_zapi_credenciais", { _tenant: tenantId });
    const cfg = (cs || []).find((x: any) => x.is_active && x.token);
    if (!cfg) {
      await supabase
        .from("fila_mensagens")
        .update({ status: "erro", processando_em: null, erro: "WhatsApp não configurado" })
        .in("id", ids);
      erros += ids.length;
      continue;
    }
    const creds: Creds = {
      instance_id: cfg.instance_id,
      token: cfg.token,
      client_token: cfg.client_token || "",
    };

    // 2. Número conectado? Se não, devolve para a fila sem gastar tentativa
    const conectado = await conferirConexao(supabase, creds);
    if (conectado !== true) {
      await liberar(
        supabase,
        ids,
        conectado === false ? "WhatsApp desconectado: reconecte o número" : undefined,
      );
      adiadas += ids.length;
      continue;
    }

    const { count } = await supabase
      .from("fila_mensagens")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenantId)
      .eq("status", "enviado")
      .gte("enviado_em", diaIso);
    let enviadosHoje = count ?? 0;
    let ultimo = 0;
    let credInvalida = false;

    for (const msg of msgs) {
      // Orçamento de tempo da execução e limite diário: o que sobrar volta para a fila
      if (credInvalida || Date.now() - inicioRun > 100_000 || enviadosHoje >= limite) {
        await liberar(supabase, [msg.id]);
        adiadas++;
        continue;
      }
      try {
        if (ultimo && imax > 0) {
          const espera = (imin + Math.random() * Math.max(imax - imin, 0)) * 1000;
          const falta = espera - (Date.now() - ultimo);
          if (falta > 0) await new Promise((ok) => setTimeout(ok, Math.min(falta, 60_000)));
        }
        // Número tem WhatsApp? (falha na consulta não bloqueia o envio)
        try {
          const ex = await zapiCall(creds, `/phone-exists/${msg.telefone}`);
          if (ex?.exists === false) {
            await supabase
              .from("fila_mensagens")
              .update({ status: "erro", processando_em: null, erro: "Número sem WhatsApp" })
              .eq("id", msg.id);
            erros++;
            continue;
          }
        } catch (_) {
          /* segue para o envio */
        }
        const resp = await zapiSendText(creds, msg.telefone, msg.mensagem);
        ultimo = Date.now();
        enviadosHoje++;
        await supabase
          .from("fila_mensagens")
          .update({
            status: "enviado",
            enviado_em: new Date().toISOString(),
            processando_em: null,
            erro: null,
            zaap_id: resp?.zaapId ? String(resp.zaapId) : null,
            message_id: resp?.messageId || resp?.id ? String(resp.messageId || resp.id) : null,
          })
          .eq("id", msg.id);
        enviados++;
      } catch (e) {
        const status = (e as any)?.status ?? 0;
        const texto = String((e as any)?.message || e).slice(0, 300);
        console.error("[fila_mensagens] falha ao enviar", msg.id, texto);
        if (status === 401 || status === 403 || status === 404) {
          // Credencial recusada: não é culpa da mensagem, não gasta tentativa
          credInvalida = true;
          await supabase.rpc("fn_zapi_set_conexao", {
            _instance: creds.instance_id,
            _conectado: false,
            _detalhe:
              "Credenciais recusadas pela Z-API (confira Instance ID, Token e Client-Token)",
          });
          await liberar(supabase, [msg.id], texto);
          adiadas++;
        } else if (status === 400 || status === 422) {
          // Rejeitada de vez (número inválido etc.): não adianta tentar de novo
          await supabase
            .from("fila_mensagens")
            .update({
              status: "erro",
              processando_em: null,
              erro: texto,
              tentativas: (msg.tentativas || 0) + 1,
            })
            .eq("id", msg.id);
          erros++;
        } else {
          // Instabilidade (429, 5xx, tempo esgotado): tenta de novo mais tarde, com espera crescente
          const tentativas = (msg.tentativas || 0) + 1;
          const fim = tentativas >= MAX_TENTATIVAS;
          await supabase
            .from("fila_mensagens")
            .update({
              status: fim ? "erro" : "pendente",
              processando_em: null,
              tentativas,
              erro: texto,
              agendado_para: new Date(Date.now() + tentativas * 5 * 60_000).toISOString(),
            })
            .eq("id", msg.id);
          erros++;
        }
      }
    }
  }

  return { enviados, erros, adiadas, total: lote.length };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // O pg_cron chama com "Authorization: Bearer <service_role>"; chamadas externas usam x-internal-secret.
  const bearer = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const srk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const viaCron = !!srk && bearer.length === srk.length && bearer === srk;
  if (!viaCron) {
    const gate = requireInternalSecret(req, corsHeaders);
    if (gate) return gate;
  }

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

      case "check-zapi-status":
        result = { success: true, ...(await checkZapiStatus(supabase)) };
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
