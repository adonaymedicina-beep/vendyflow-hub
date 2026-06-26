/**
 * VENDY360-DOC — Edge Function — index
 * Arquivo: supabase/functions/abacatepay-webhook/index.ts
 *
 * Edge Function Deno executada no Supabase para tarefas que exigem service_role ou ambiente isolado.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-abacatepay-signature',
}

const verifySignature = async (secret: string, body: string, signature: string) => {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  
  const sigBytes = new Uint8Array(signature.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
  
  return await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    encoder.encode(body)
  );
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const signature = req.headers.get('x-abacatepay-signature')
    const webhookSecret = Deno.env.get('ABACATEPAY_WEBHOOK_SECRET')
    
    const bodyText = await req.text()
    
    if (webhookSecret && signature) {
      const isValid = await verifySignature(webhookSecret, bodyText, signature);
      if (!isValid) {
        console.error("Assinatura AbacatePay inválida!");
        return new Response(JSON.stringify({ error: 'Invalid signature' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      console.log("Assinatura AbacatePay verificada com sucesso.")
    }

    const payload = JSON.parse(bodyText)
    const { event, data } = payload
    
    console.log("Evento AbacatePay recebido: " + event, data)

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const abacatepaySubscriptionId = data.id
    
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*, tenants(*)')
      .eq('abacatepay_subscription_id', abacatepaySubscriptionId)
      .single()

    if (subError || !subscription) {
      console.error('Assinatura não encontrada:', abacatepaySubscriptionId)
      return new Response(JSON.stringify({ error: 'Subscription not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const tenantId = subscription.tenant_id

    switch (event) {
      case 'subscription.active':
        await supabase
          .from('tenants')
          .update({ status: 'active', plan: subscription.plan })
          .eq('id', tenantId)
        
        await supabase
          .from('subscriptions')
          .update({ status: 'active' })
          .eq('id', subscription.id)

        await supabase.functions.invoke('marketing-automations', {
          body: { event: 'welcome', tenantId }
        })
        break

      case 'subscription.paid':
        const newEnd = new Date()
        if (subscription.billing_cycle === 'yearly') {
          newEnd.setFullYear(newEnd.getFullYear() + 1)
        } else {
          newEnd.setMonth(newEnd.getMonth() + 1)
        }

        await supabase
          .from('subscriptions')
          .update({ 
            status: 'active',
            current_period_start: new Date().toISOString(),
            current_period_end: newEnd.toISOString()
          })
          .eq('id', subscription.id)
        break

      case 'subscription.overdue':
        await supabase
          .from('tenants')
          .update({ status: 'past_due' })
          .eq('id', tenantId)
        
        await supabase
          .from('subscriptions')
          .update({ status: 'past_due' })
          .eq('id', subscription.id)

        await supabase.functions.invoke('marketing-automations', {
          body: { event: 'payment_overdue', tenantId }
        })
        break

      case 'subscription.canceled':
        await supabase
          .from('tenants')
          .update({ 
            status: 'canceled',
            canceled_at: new Date().toISOString()
          })
          .eq('id', tenantId)
        
        await supabase
          .from('subscriptions')
          .update({ 
            status: 'canceled',
            canceled_at: new Date().toISOString()
          })
          .eq('id', subscription.id)
        break


      case 'charge.expired':
        await supabase.functions.invoke('marketing-automations', {
          body: { event: 'pix_expired', tenantId }
        })
        break

      default:
        console.log("Tipo de evento não tratado: " + event)
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error('Erro no Webhook:', error.message)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
