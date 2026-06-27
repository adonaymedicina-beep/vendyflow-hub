/**
 * VENDY360-DOC — Helper de auditoria do painel admin
 * Arquivo: src/lib/audit.ts
 *
 * Registra uma ação no admin_audit_log. Falhas são apenas logadas no
 * console — auditoria nunca deve quebrar a ação principal do usuário.
 */
import { supabase } from "@/integrations/supabase/client";

export type AdminAuditTipo =
  | "admin_login"
  | "plano_alterado"
  | "trial_estendido"
  | "assinatura_cancelada"
  | "desconto_aplicado"
  | "impersonacao_iniciada"
  | "impersonacao_encerrada"
  | "broadcast_enviado"
  | "feature_flag_alterada"
  | "tag_alterada"
  | "lead_convertido"
  | "nudge_enviado";

export async function insertAuditLog(input: {
  tipo_acao: AdminAuditTipo;
  descricao: string;
  tenant_id?: string | null;
  payload?: Record<string, unknown> | null;
}) {
  try {
    const u = (await supabase.auth.getUser()).data.user;
    if (!u) return;
    await supabase.from("admin_audit_log").insert({
      admin_user_id: u.id,
      tipo_acao: input.tipo_acao,
      tenant_id: input.tenant_id ?? null,
      descricao: input.descricao,
      payload: (input.payload ?? null) as any,
    });
  } catch (err) {
    console.warn("[audit] insertAuditLog falhou:", err);
  }
}

export const AUDIT_TIPOS: { value: AdminAuditTipo; label: string; category: "acesso" | "financeiro" | "comunicacao" | "configuracao" }[] = [
  { value: "admin_login", label: "Login admin", category: "acesso" },
  { value: "impersonacao_iniciada", label: "Impersonação iniciada", category: "acesso" },
  { value: "impersonacao_encerrada", label: "Impersonação encerrada", category: "acesso" },
  { value: "plano_alterado", label: "Plano alterado", category: "financeiro" },
  { value: "trial_estendido", label: "Trial estendido", category: "financeiro" },
  { value: "assinatura_cancelada", label: "Assinatura cancelada", category: "financeiro" },
  { value: "desconto_aplicado", label: "Desconto aplicado", category: "financeiro" },
  { value: "broadcast_enviado", label: "Broadcast enviado", category: "comunicacao" },
  { value: "nudge_enviado", label: "Nudge enviado", category: "comunicacao" },
  { value: "feature_flag_alterada", label: "Feature flag alterada", category: "configuracao" },
  { value: "tag_alterada", label: "Tag alterada", category: "configuracao" },
  { value: "lead_convertido", label: "Lead convertido", category: "configuracao" },
];

export const AUDIT_CATEGORY_STYLES: Record<string, { bg: string; text: string; border: string; label: string }> = {
  acesso: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", label: "Acesso" },
  financeiro: { bg: "bg-[#EEEDFE]", text: "text-[#4F3EF5]", border: "border-[#D5D1FB]", label: "Financeiro" },
  comunicacao: { bg: "bg-emerald-50", text: "text-[#0F6E56]", border: "border-emerald-200", label: "Comunicação" },
  configuracao: { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200", label: "Configuração" },
};

export function tipoCategory(tipo: string): keyof typeof AUDIT_CATEGORY_STYLES {
  const found = AUDIT_TIPOS.find((t) => t.value === tipo);
  return (found?.category ?? "configuracao") as keyof typeof AUDIT_CATEGORY_STYLES;
}
