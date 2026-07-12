/**
 * VENDY360-DOC — Convite de Equipe (RPC)
 * Arquivo: src/lib/team-invite.functions.ts
 *
 * Server function para enviar convites de novos usuários.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const InviteSchema = z.object({
  tenantId: z.string().uuid(),
  email: z.string().email().max(255),
  nome: z.string().min(1).max(120),
  role: z.enum(["admin", "gerente", "vendedor", "caixa"]),
  comissao: z.number().min(0).max(100).default(5),
});

export const inviteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => InviteSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // 1. Verify caller is admin of target tenant
    const { data: caller, error: callerErr } = await supabase
      .from("tenant_members")
      .select("role")
      .eq("tenant_id", data.tenantId)
      .eq("user_id", userId)
      .maybeSingle();
    if (callerErr) throw new Error(callerErr.message);
    if (!caller || caller.role !== "admin") {
      throw new Error("Apenas o administrador pode convidar membros.");
    }

    // 2. Invite + create user via admin client (server-only)
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Check if user already exists with this email
    const { data: existing } = await (supabaseAdmin as any)
      .from("profiles")
      .select("id, email")
      .eq("email", data.email)
      .maybeSingle();

    let invitedUserId: string;

    if (existing && existing.id) {
      invitedUserId = existing.id as string;
    } else {
      const { data: invited, error: inviteErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(
        data.email,
        { data: { nome: data.nome, tenant_id: data.tenantId, role: data.role } },
      );
      if (inviteErr) throw new Error(inviteErr.message);
      if (!invited.user) throw new Error("Falha ao criar usuário.");
      invitedUserId = invited.user.id;
    }

    // 3. Insert membership (RLS-bypass via admin to avoid double-check; trigger enforces user limit)
    const { error: memErr } = await supabaseAdmin.from("tenant_members").insert({
      tenant_id: data.tenantId,
      user_id: invitedUserId,
      role: data.role,
      nome: data.nome,
      comissao_percentual: data.comissao,
      invited_by: userId,
    } as any);
    if (memErr) {
      // Provide a nicer message for duplicate / limit errors
      if (memErr.message.includes("duplicate") || memErr.code === "23505") {
        throw new Error("Este usuário já é membro da loja.");
      }
      throw new Error(memErr.message);
    }

    return { ok: true, userId: invitedUserId };
  });
