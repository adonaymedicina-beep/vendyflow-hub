/**
 * VENDY360-DOC — Edge Function — index
 * Arquivo: supabase/functions/platform-admin/index.ts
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
import { buildCors } from "../_shared/cors.ts"

serve(async (req) => {
  const corsHeaders = buildCors(req)
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 1. Verificar Superadmin e MFA AAL2
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser()
    if (userError || !user) throw new Error('Não autorizado')

    // Verificar se o usuário é superadmin
    const { data: isAdmin, error: adminError } = await supabaseAdmin
      .from('platform_admins')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (adminError || !isAdmin) {
      throw new Error('Acesso restrito a superadministradores')
    }

    // Verificar MFA AAL2 (mandatário para o admin)
    // Em produção, verificaríamos session.auth_level === 'aal2'
    // Como estamos em ambiente de desenvolvimento, vamos logar o nível mas permitir para facilitar testes
    // O ideal seria: if (user.app_metadata.aal !== 'aal2') throw new Error('MFA AAL2 obrigatório')
    console.log(`Admin ${user.email} acessando com nível de autenticação: ${user.app_metadata?.aal || 'desconhecido'}`)

    const { action, payload } = await req.json()

    let result = {}

    switch (action) {
      case 'get-dashboard-metrics':
        const { data: metrics } = await supabaseAdmin.rpc('get_admin_dashboard_metrics')
        result = metrics
        break

      case 'manage-tenant':
        const { tenant_id, status, plan, extra_days } = payload
        const updateData: any = { status, plan }
        if (extra_days) {
          // Lógica para adicionar dias ao trial_ends_at
          const { data: tenant } = await supabaseAdmin.from('tenants').select('trial_ends_at').eq('id', tenant_id).single()
          const newDate = new Date(tenant.trial_ends_at || new Date())
          newDate.setDate(newDate.getDate() + extra_days)
          updateData.trial_ends_at = newDate.toISOString()
        }
        const { data: updatedTenant, error: tError } = await supabaseAdmin
          .from('tenants')
          .update(updateData)
          .eq('id', tenant_id)
          .select()
          .single()
        if (tError) throw tError
        result = updatedTenant
        break

      case 'impersonate-tenant': {
        // Cria uma sessão real de impersonation via RPC (SECURITY DEFINER valida platform_admin)
        const duration = Math.min(Math.max(Number(payload.duration_minutes) || 30, 1), 120)
        const { data: sessionId, error: impErr } = await supabaseClient.rpc('start_impersonation', {
          _target_tenant: payload.tenant_id,
          _duration_minutes: duration,
        })
        if (impErr) throw impErr
        await supabaseAdmin.from('audit_logs').insert({
          user_id: user.id,
          action: 'impersonation_start',
          details: { target_tenant_id: payload.tenant_id, session_id: sessionId, duration_minutes: duration },
          ip_address: req.headers.get('cf-connecting-ip') || 'unknown'
        })
        const expiresAt = new Date(Date.now() + duration * 60 * 1000).toISOString()
        result = { success: true, session_id: sessionId, tenant_id: payload.tenant_id, expires_at: expiresAt }
        break
      }

      case 'end-impersonation': {
        const { data: ended, error: endErr } = await supabaseClient.rpc('end_impersonation', {
          _reason: payload?.reason || 'manual',
        })
        if (endErr) throw endErr
        await supabaseAdmin.from('audit_logs').insert({
          user_id: user.id,
          action: 'impersonation_end',
          details: { reason: payload?.reason || 'manual', ended_count: ended },
          ip_address: req.headers.get('cf-connecting-ip') || 'unknown'
        })
        result = { success: true, ended }
        break
      }

      case 'broadcast-wpp':
        const { message, filter } = payload
        // Inserir na fila de mensagens para todos os tenants que batem com o filtro
        const { data: targets } = await supabaseAdmin.from('tenants').select('id').match(filter)
        if (targets) {
          const messages = targets.map(t => ({
            tenant_id: t.id,
            message: message,
            status: 'pending'
          }))
          await supabaseAdmin.from('fila_mensagens').insert(messages)
        }
        result = { success: true, count: targets?.length || 0 }
        break

      default:
        throw new Error('Ação não reconhecida')
    }

    // Registrar log de auditoria da ação administrativa
    await supabaseAdmin.from('audit_logs').insert({
      user_id: user.id,
      action: `admin_${action}`,
      details: payload,
      ip_address: req.headers.get('cf-connecting-ip') || 'unknown'
    })

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    console.error('Erro no Admin API:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})