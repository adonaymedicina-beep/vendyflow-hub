/**
 * VENDY360-DOC — Edge Function — index
 * Arquivo: supabase/functions/welcome-email/index.ts
 *
 * Edge Function Deno executada no Supabase para tarefas que exigem service_role ou ambiente isolado.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, name, planName, startDate, endDate, accessLink, supportInfo } = await req.json();

    // Só aceita chamada de usuário autenticado, e apenas para o próprio e-mail
    // (antes qualquer pessoa podia disparar e-mails em nome da plataforma).
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const authClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false },
      },
    );
    const { data: userRes, error: userErr } = await authClient.auth.getUser();
    if (
      userErr ||
      !userRes?.user ||
      userRes.user.email?.toLowerCase() !== String(email ?? "").toLowerCase()
    ) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Logging the intent
    const { data: logData, error: logError } = await supabase
      .from("email_logs")
      .insert({
        recipient_email: email,
        subject: "Bem-vindo à Vendy360!",
        type: "welcome_email",
        status: "pending",
      })
      .select()
      .single();

    if (logError) throw logError;

    // O envio real de e-mail ainda não está configurado (será feito com Resend).
    // Enquanto isso o log fica como "skipped" — antes ele era marcado "sent" sem enviar nada.
    const success = false;

    await supabase
      .from("email_logs")
      .update({
        status: success ? "sent" : "skipped",
        error_message: success ? null : "Envio de e-mail não configurado",
      })
      .eq("id", logData.id);

    return new Response(JSON.stringify({ message: "Email processed", logId: logData.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
