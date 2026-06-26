/**
 * VENDY360-DOC — Edge Function — index
 * Arquivo: supabase/functions/system-automations/index.ts
 *
 * Edge Function Deno executada no Supabase para tarefas que exigem service_role ou ambiente isolado.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { task } = await req.json()
    console.log(`Executando automação: ${task}`)

    let result = { success: true, message: 'Tarefa concluída' }

    switch (task) {
      case 'check-trial-expiry':
        // Enviar WPP para tenants que expiraram hoje
        // Lógica de envio de mensagem via Z-API ou similar
        break

      case 'check-payment-due':
        // Alerta de inadimplência
        break

      case 'boletos-alerts':
        // Alertas WPP 3 dias, 1 dia e no vencimento
        break

      case 'fiscal-alerts':
        // Alertas de impostos para admin e contador
        break

      case 'data-retention-warning':
        // WPP 'dados apagados em 5 dias'
        break

      case 'inactivity-alert':
        // Tenants sem login > 5 dias
        break

      case 'generate-insights':
        // Gemini gera insights para tenants Empresarial
        // Aqui chamaria a API do Gemini
        break

      case 'check-nps-send':
        // Envia NPS para vendas de 2 dias sem avaliação
        break

      case 'rh-aniversarios':
        // WPP parabéns funcionário + alerta gestor
        break

      case 'rh-ferias-vencendo':
        // Alerta férias próximas ao vencimento
        break

      case 'monthly-invoice':
        // Gera cobranças no Abacatepay
        break

      case 'process-referrals':
        // Job mensal (dia 1, 07:00) valida e aplica recompensas
        // 1. Buscar referrals status 'pending' com indicados que já pagaram
        // 2. Criar rewards de 'free_month' para o indicador
        // 3. Atualizar status do referral para 'converted'
        console.log('Processando recompensas de indicação...')
        break

      default:
        return new Response(JSON.stringify({ error: 'Tarefa desconhecida' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        })
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    console.error('Erro na automação:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})
