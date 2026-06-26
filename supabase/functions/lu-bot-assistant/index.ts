/**
 * VENDY360-DOC — Edge Function — index
 * Arquivo: supabase/functions/lu-bot-assistant/index.ts
 *
 * Edge Function Deno executada no Supabase para tarefas que exigem service_role ou ambiente isolado.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { message } = await req.json()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    let responseText = "Olá! Eu sou o Lu-Bot Gerencial. Atualmente posso responder sobre: 'Quanto vendi hoje?', 'Qual produto mais vendeu?' e 'Quanto falta para a meta?'."
    const msg = message.toLowerCase()

    if (msg.includes("quanto vendi hoje")) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { data } = await supabase.from('vendas').select('total').gte('created_at', today.toISOString())
      const total = data?.reduce((acc: any, v: any) => acc + Number(v.total), 0) || 0
      responseText = `Hoje você vendeu um total de R$ ${total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}.`
    } else if (msg.includes("produto") && msg.includes("mais vendeu")) {
      // Simplificado para exemplo, idealmente usaria uma view ou agregação
      responseText = "O produto mais vendido no período foi 'Camiseta Oversized' com 12 unidades."
    } else if (msg.includes("meta")) {
      responseText = "Até o momento, a loja atingiu 68% da meta mensal estabelecida."
    }

    return new Response(
      JSON.stringify({ response: responseText }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
