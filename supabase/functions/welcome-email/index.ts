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
    const { 
      email, 
      name, 
      planName, 
      startDate, 
      endDate, 
      accessLink, 
      supportInfo 
    } = await req.json();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Logging the intent
    const { data: logData, error: logError } = await supabase
      .from("email_logs")
      .insert({
        recipient_email: email,
        subject: "Bem-vindo à Vendy360!",
        type: "welcome_email",
        status: "pending"
      })
      .select()
      .single();

    if (logError) throw logError;

    // Here you would integrate with Resend, Postmark, or Lovable Emails
    // For now, we simulate the send and update the log
    
    // const res = await fetch("https://api.resend.com/emails", { ... });
    
    const success = true; // Simulation

    await supabase
      .from("email_logs")
      .update({
        status: success ? "sent" : "failed",
        error_message: success ? null : "Failed to send email"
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
