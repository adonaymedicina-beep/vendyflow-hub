/**
 * VENDY360-DOC — Helpers de Segurança
 * Arquivo: src/lib/security.ts
 *
 * Sanitização, validação e helpers de segurança.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { supabase } from "@/integrations/supabase/client";

export async function checkRateLimit(action: string, maxAttempts: number, windowMinutes: number) {
  const { data, error } = await supabase.rpc("check_rate_limit", {
    p_action: action,
    p_max_attempts: maxAttempts,
    p_window_minutes: windowMinutes,
  });

  if (error) {
    console.error("Rate limit check failed:", error);
    // FAIL CLOSED: bloqueia a ação quando não conseguimos avaliar o limite,
    // caso contrário um atacante que force erros contornaria o rate limit.
    return false;
  }

  return data;
}

export async function logSecurityEvent(tenantId: string, eventType: string, details: any) {
  const { error } = await supabase.from("security_events").insert({
    tenant_id: tenantId,
    event_type: eventType,
    details,
  });

  if (error) {
    console.error("Failed to log security event:", error);
  }
}

export async function logAuditAction(
  tenantId: string,
  action: string,
  resource: string,
  resourceId: string,
  details: any = {},
) {
  const { error } = await supabase.rpc("log_audit_action", {
    p_tenant_id: tenantId,
    p_action: action,
    p_resource: resource,
    p_resource_id: resourceId,
    p_details: details,
  });

  if (error) {
    console.error("Failed to log audit action:", error);
  }
}
