/**
 * VENDY360-DOC — Server functions de administração de equipe
 * Arquivo: src/lib/team-admin.functions.ts
 *
 * `deactivateTeamMember`: marca tenant_members.ativo = false e revoga a
 *  sessão ativa do usuário (Auth Admin signOut) para que o JWT em uso pare
 *  imediatamente de funcionar, sem esperar expirar.
 *
 *  Regras:
 *    - Só admin/owner do MESMO tenant do alvo pode chamar.
 *    - Não permite auto-desativação (evita se trancar fora do próprio tenant).
 *    - `supabaseAdmin` é carregado dentro do handler (padrão TanStack Start).
 */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Input = { memberId: string };

export const deactivateTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: Input) => {
    if (!data?.memberId || typeof data.memberId !== "string") {
      throw new Error("memberId obrigatório");
    }
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // 1) Carrega o alvo e valida que existe
    const { data: target, error: targetErr } = await supabase
      .from("tenant_members")
      .select("id, tenant_id, user_id, ativo")
      .eq("id", data.memberId)
      .maybeSingle();
    if (targetErr) throw targetErr;
    if (!target) throw new Error("Membro não encontrado");
    if (target.user_id === userId) {
      throw new Error("Você não pode desativar a si mesmo");
    }

    // 2) Confirma que o chamador é admin/owner do MESMO tenant
    const { data: caller, error: callerErr } = await supabase
      .from("tenant_members")
      .select("role, ativo")
      .eq("tenant_id", target.tenant_id)
      .eq("user_id", userId)
      .maybeSingle();
    if (callerErr) throw callerErr;
    if (!caller || !caller.ativo || !["admin", "owner"].includes(caller.role)) {
      throw new Error("Sem permissão para desativar membros deste tenant");
    }

    // 3) Soft-delete via cliente do próprio usuário (RLS valida também)
    const { error: updErr } = await supabase
      .from("tenant_members")
      .update({ ativo: false })
      .eq("id", data.memberId);
    if (updErr) throw updErr;

    // 4) Revoga a sessão ativa do alvo (Admin API). Falha aqui NÃO reverte
    //    a desativação — a RLS já protege o acesso a partir da próxima
    //    validação de token; o signOut apenas encurta o intervalo.
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.auth.admin.signOut(target.user_id, "global");
    } catch (e) {
      console.warn("[deactivateTeamMember] signOut falhou:", (e as Error)?.message);
    }

    return { ok: true };
  });
