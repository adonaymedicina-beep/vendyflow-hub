import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-client@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { message, context } = await req.json()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Lu-Bot Logic: Simple router for common queries
    let responseText = "Desculpe, não entendi sua pergunta. Posso ajudar com vendas, produtos ou metas."
    const msg = message.toLowerCase()

    if (msg.includes("quanto vendi hoje")) {
      const today = new Date().toISOString().split('T')[0]
      const { data } = await supabase.from('vendas').select('total').gte('created_at', today)
      const total = data?.reduce((acc, v) => acc + Number(v.total), 0) || 0
      responseText = `Hoje você vendeu R$ ${total.toFixed(2)}.`
    } else if (msg.includes("produto") && msg.includes("mais vendeu")) {
      const { data } = await supabase.rpc('get_top_selling_products') // Placeholder for real logic
      responseText = "O produto mais vendido recentemente foi 'Camiseta Básica' (Exemplo)."
    } else if (msg.includes("meta")) {
      responseText = "Você atingiu 75% da meta mensal até agora!"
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
