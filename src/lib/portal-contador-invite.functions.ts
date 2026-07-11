/**
 * VENDY360-DOC — Convite do Contador (server fn)
 * Arquivo: src/lib/portal-contador-invite.functions.ts
 *
 * Cria (ou reaproveita) o usuário do contador via Auth Admin e insere
 * o vínculo em `portal_contador_acessos` para o tenant do admin logado.
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Schema = z.object({
  tenantId: z.string().uuid(),
  nome: z.string().min(1).max(120),
  email: z.string().email().max(255),
  cpf: z.string().max(32).optional().nullable(),
});

export const inviteContador = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => Schema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // 1. Verify caller is admin of this tenant
    const { data: caller, error: callerErr } = await supabase
      .from("tenant_members")
      .select("role")
      .eq("tenant_id", data.tenantId)
      .eq("user_id", userId)
      .maybeSingle();
    if (callerErr) throw new Error(callerErr.message);
    if (!caller || caller.role !== "admin") {
      throw new Error("Apenas o administrador pode configurar o acesso do contador.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 2. Reuse existing profile if this email is already registered
    const { data: existing } = await (supabaseAdmin as any)
      .from("profiles")
      .select("id, email")
      .eq("email", data.email)
      .maybeSingle();

    let contadorUserId: string;
    if (existing?.id) {
      contadorUserId = existing.id as string;
    } else {
      const { data: invited, error: inviteErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(
        data.email,
        { data: { nome: data.nome, tenant_id: data.tenantId, role: "contador" } },
      );
      if (inviteErr) throw new Error(inviteErr.message);
      if (!invited.user) throw new Error("Falha ao criar usuário do contador.");
      contadorUserId = invited.user.id;
    }

    // 3. Insert the access row (bypass RLS on write; policies are read-scoped).
    const { error: insErr } = await supabaseAdmin.from("portal_contador_acessos").insert({
      tenant_id: data.tenantId,
      user_id: contadorUserId,
      nome_contador: data.nome,
      email_contador: data.email,
      cpf_contador: data.cpf || null,
      ativo: true,
    } as any);
    if (insErr) {
      if (insErr.code === "23505" || insErr.message.includes("duplicate")) {
        throw new Error("Este contador já está vinculado a esta loja.");
      }
      throw new Error(insErr.message);
    }

    return { ok: true };
  });
