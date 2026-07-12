/**
 * VENDY360-DOC — Edge Function — index
 * Arquivo: supabase/functions/platform-admin/index.ts
 *
 * Edge Function Deno para tarefas administrativas com service_role.
 * Validação com Zod em TODOS os cases; allowlist explícita em broadcast;
 * rate limit por admin; erros genéricos no response (detalhes só em log).
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { buildCors } from "../_shared/cors.ts";

// ---------- Schemas ----------
const TENANT_STATUS = ["trial", "active", "canceled", "suspended", "past_due"] as const;
const TENANT_PLAN = ["starter", "profissional", "empresarial"] as const;
const BROADCAST_STATUS = ["trial", "active", "canceled", "suspended", "past_due"] as const;

const manageTenantSchema = z
  .object({
    tenant_id: z.string().uuid(),
    status: z.enum(TENANT_STATUS).optional(),
    plan: z.enum(TENANT_PLAN).optional(),
    extra_days: z.number().int().min(1).max(90).optional(),
  })
  .refine((v) => v.status !== undefined || v.plan !== undefined || v.extra_days !== undefined, {
    message: "Informe ao menos um campo para atualizar",
  });

const broadcastFilterSchema = z
  .object({
    status: z.enum(BROADCAST_STATUS).optional(),
    plan: z.enum(TENANT_PLAN).optional(),
  })
  .strict(); // rejeita colunas fora da allowlist

const broadcastSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  filter: broadcastFilterSchema.default({}),
  expected_count: z.number().int().nonnegative().optional(), // confirmação dupla
});

const impersonateSchema = z.object({
  tenant_id: z.string().uuid(),
  duration_minutes: z.number().int().min(1).max(120).optional(),
});

const endImpersonationSchema = z
  .object({
    reason: z.string().max(200).optional(),
  })
  .partial();

const BROADCAST_LIMIT_PER_HOUR = 5;

function jsonResponse(body: unknown, status: number, corsHeaders: HeadersInit) {
  return new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status,
  });
}

serve(async (req) => {
  const corsHeaders = buildCors(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  let user: { id: string; email?: string; app_metadata?: Record<string, unknown> } | null = null;
  let action = "";
  let payload: unknown = {};

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: req.headers.get("Authorization")! } } },
    );

    // 1. Auth
    const {
      data: { user: authUser },
      error: userError,
    } = await supabaseClient.auth.getUser();
    if (userError || !authUser) return jsonResponse({ error: "Não autorizado" }, 401, corsHeaders);
    user = authUser;

    // 2. Superadmin
    const { data: isAdmin, error: adminError } = await supabaseAdmin
      .from("platform_admins")
      .select("id")
      .eq("user_id", user.id)
      .single();
    if (adminError || !isAdmin) {
      return jsonResponse({ error: "Acesso restrito a superadministradores" }, 403, corsHeaders);
    }

    // 3. MFA note (dev)
    console.log(`Admin ${user.email} aal=${user.app_metadata?.aal || "unknown"}`);

    // 4. Parse body
    let body: { action?: string; payload?: unknown };
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Payload JSON inválido" }, 400, corsHeaders);
    }
    action = String(body?.action || "");
    payload = body?.payload ?? {};

    let result: unknown = {};

    switch (action) {
      case "get-dashboard-metrics": {
        const { data: metrics, error } = await supabaseAdmin.rpc("get_admin_dashboard_metrics");
        if (error) throw error;
        result = metrics;
        break;
      }

      case "manage-tenant": {
        const parsed = manageTenantSchema.safeParse(payload);
        if (!parsed.success) {
          return jsonResponse(
            { error: "Parâmetros inválidos", issues: parsed.error.issues },
            400,
            corsHeaders,
          );
        }
        const { tenant_id, status, plan, extra_days } = parsed.data;
        const updateData: Record<string, unknown> = {};
        if (status !== undefined) updateData.status = status;
        if (plan !== undefined) updateData.plan = plan;

        if (extra_days) {
          const { data: tenant, error: tenantErr } = await supabaseAdmin
            .from("tenants")
            .select("trial_ends_at")
            .eq("id", tenant_id)
            .maybeSingle();
          if (tenantErr) throw tenantErr;
          if (!tenant) {
            return jsonResponse({ error: "Tenant não encontrado" }, 404, corsHeaders);
          }
          const base = tenant.trial_ends_at ? new Date(tenant.trial_ends_at) : new Date();
          base.setDate(base.getDate() + extra_days);
          updateData.trial_ends_at = base.toISOString();
        }

        const { data: updatedTenant, error: tError } = await supabaseAdmin
          .from("tenants")
          .update(updateData)
          .eq("id", tenant_id)
          .select()
          .maybeSingle();
        if (tError) throw tError;
        if (!updatedTenant) {
          return jsonResponse({ error: "Tenant não encontrado" }, 404, corsHeaders);
        }
        result = updatedTenant;
        break;
      }

      case "impersonate-tenant": {
        const parsed = impersonateSchema.safeParse(payload);
        if (!parsed.success) {
          return jsonResponse(
            { error: "Parâmetros inválidos", issues: parsed.error.issues },
            400,
            corsHeaders,
          );
        }
        const duration = parsed.data.duration_minutes ?? 30;
        const { data: sessionId, error: impErr } = await supabaseClient.rpc("start_impersonation", {
          _target_tenant: parsed.data.tenant_id,
          _duration_minutes: duration,
        });
        if (impErr) throw impErr;
        await supabaseAdmin.from("audit_logs").insert({
          user_id: user.id,
          action: "impersonation_start",
          details: {
            target_tenant_id: parsed.data.tenant_id,
            session_id: sessionId,
            duration_minutes: duration,
          },
          ip_address: req.headers.get("cf-connecting-ip") || "unknown",
        });
        const expiresAt = new Date(Date.now() + duration * 60 * 1000).toISOString();
        result = {
          success: true,
          session_id: sessionId,
          tenant_id: parsed.data.tenant_id,
          expires_at: expiresAt,
        };
        break;
      }

      case "end-impersonation": {
        const parsed = endImpersonationSchema.safeParse(payload ?? {});
        if (!parsed.success) {
          return jsonResponse(
            { error: "Parâmetros inválidos", issues: parsed.error.issues },
            400,
            corsHeaders,
          );
        }
        const reason = parsed.data.reason || "manual";
        const { data: ended, error: endErr } = await supabaseClient.rpc("end_impersonation", {
          _reason: reason,
        });
        if (endErr) throw endErr;
        await supabaseAdmin.from("audit_logs").insert({
          user_id: user.id,
          action: "impersonation_end",
          details: { reason, ended_count: ended },
          ip_address: req.headers.get("cf-connecting-ip") || "unknown",
        });
        result = { success: true, ended };
        break;
      }

      case "broadcast-wpp": {
        const parsed = broadcastSchema.safeParse(payload);
        if (!parsed.success) {
          return jsonResponse(
            { error: "Parâmetros inválidos", issues: parsed.error.issues },
            400,
            corsHeaders,
          );
        }
        const { message, filter, expected_count } = parsed.data;

        // Rate limit: BROADCAST_LIMIT_PER_HOUR por admin
        const sinceIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
        const { count: recentCount, error: rateErr } = await supabaseAdmin
          .from("audit_logs")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("action", "admin_broadcast-wpp")
          .gte("created_at", sinceIso);
        if (rateErr) throw rateErr;
        if ((recentCount ?? 0) >= BROADCAST_LIMIT_PER_HOUR) {
          return jsonResponse(
            {
              error: `Limite de ${BROADCAST_LIMIT_PER_HOUR} broadcasts por hora atingido. Tente mais tarde.`,
            },
            429,
            corsHeaders,
          );
        }

        // Query com allowlist já garantida pelo schema .strict()
        let query = supabaseAdmin.from("tenants").select("id");
        if (filter.status) query = query.eq("status", filter.status);
        if (filter.plan) query = query.eq("plan", filter.plan);
        const { data: targets, error: tErr } = await query;
        if (tErr) throw tErr;

        // Confirmação dupla: se o front enviou expected_count, deve bater
        const actualCount = targets?.length ?? 0;
        if (expected_count !== undefined && expected_count !== actualCount) {
          return jsonResponse(
            {
              error: "Contagem de destinatários divergente. Reabra a confirmação.",
              expected: expected_count,
              actual: actualCount,
            },
            409,
            corsHeaders,
          );
        }
        if (expected_count === undefined) {
          // Preview mode: devolve contagem para o front confirmar
          return jsonResponse({ preview: true, count: actualCount }, 200, corsHeaders);
        }

        if (actualCount > 0) {
          const messages = targets!.map((t) => ({
            tenant_id: t.id,
            message,
            status: "pending",
          }));
          const { error: insErr } = await supabaseAdmin.from("fila_mensagens").insert(messages);
          if (insErr) throw insErr;
        }
        result = { success: true, count: actualCount };
        break;
      }

      default:
        return jsonResponse(
          { error: `Ação desconhecida: ${action || "(vazio)"}` },
          400,
          corsHeaders,
        );
    }

    // Log de auditoria — não incluir mensagem crua em broadcast
    const auditDetails: Record<string, unknown> =
      action === "broadcast-wpp"
        ? { filter: (payload as any)?.filter, count: (result as any)?.count }
        : (payload as Record<string, unknown>);
    await supabaseAdmin.from("audit_logs").insert({
      user_id: user.id,
      action: `admin_${action}`,
      details: auditDetails,
      ip_address: req.headers.get("cf-connecting-ip") || "unknown",
    });

    return jsonResponse(result, 200, corsHeaders);
  } catch (error) {
    // Log completo server-side, resposta genérica
    console.error("Erro no Admin API:", { action, userId: user?.id, error });
    return jsonResponse({ error: "Erro interno ao processar a solicitação" }, 500, corsHeaders);
  }
});
