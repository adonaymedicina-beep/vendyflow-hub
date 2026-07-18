-- Sprint 1: Add explicit RLS policies to lubot_mensagens_recebidas
-- This table is a webhook dedup table populated by service_role (Z-API webhook).
-- Add explicit policies so intent is clear and audit warnings are resolved.

-- Read: only owner/admin of the tenant can see
CREATE POLICY "tenant admins can read lubot messages"
ON public.lubot_mensagens_recebidas
FOR SELECT
TO authenticated
USING (
  tenant_id IN (
    SELECT tm.tenant_id
    FROM public.tenant_members tm
    WHERE tm.user_id = auth.uid()
      AND tm.role = ANY (ARRAY['owner','admin'])
  )
);

-- Writes: only service_role (webhook). No policy for authenticated = denied.
-- service_role bypasses RLS, so no INSERT/UPDATE/DELETE policy is needed.

-- Ensure service_role has explicit grants (defensive)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lubot_mensagens_recebidas TO service_role;
GRANT SELECT ON public.lubot_mensagens_recebidas TO authenticated;