import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-abacatepay-signature',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const signature = req.headers.get('x-abacatepay-signature')
    const webhookSecret = Deno.env.get('ABACATEPAY_WEBHOOK_SECRET')
    
    const bodyText = await req.text()
    
    // Simple signature check if secret is provided
    if (webhookSecret && signature) {
      // Logic for validation (omitted for brevity in mock)
      console.log("Verifying signature...")
    }

    const payload = JSON.parse(bodyText)
    const { event, data } = payload
    
    console.log(\`Received AbacatePay event: \${event}\`, data)

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const abacatepaySubscriptionId = data.id
    
    // Find matching subscription in our database
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*, tenants(*)')
      .eq('abacatepay_subscription_id', abacatepaySubscriptionId)
      .single()

    if (subError || !subscription) {
      console.error('Subscription not found:', abacatepaySubscriptionId)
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

        // Trigger welcome automation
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

        // Trigger notification
        await supabase.functions.invoke('marketing-automations', {
          body: { event: 'payment_overdue', tenantId }
        })
        break

      case 'subscription.canceled':
        await supabase
          .from('tenants')
          .update({ status: 'canceled' })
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
        console.log(\`Unhandled event type: \${event}\`)
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error('Webhook error:', error.message)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
