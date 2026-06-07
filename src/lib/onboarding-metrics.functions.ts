import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const Schema = z.object({
  tenantId: z.string().uuid(),
  event: z.enum(["step_started", "step_completed", "step_skipped", "onboarding_completed"]),
  step: z.string().min(1).max(64).optional(),
  details: z.record(z.string().min(1).max(64), z.any()).optional(),
});

export const logOnboardingEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Schema.parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { error } = await supabaseAdmin.from("audit_logs").insert({
      tenant_id: data.tenantId,
      actor_user_id: userId,
      action: `onboarding.${data.event}`,
      resource: "onboarding",
      resource_id: data.step ?? null,
      details: data.details ?? {},
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
