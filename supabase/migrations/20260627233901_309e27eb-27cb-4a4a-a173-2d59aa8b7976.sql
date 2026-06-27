CREATE TABLE IF NOT EXISTS public.admin_nudge_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  admin_user_id UUID NOT NULL,
  mensagem TEXT NOT NULL,
  enviado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_nudge_log_tenant ON public.admin_nudge_log(tenant_id, enviado_em DESC);

GRANT SELECT, INSERT ON public.admin_nudge_log TO authenticated;
GRANT ALL ON public.admin_nudge_log TO service_role;

ALTER TABLE public.admin_nudge_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins can view nudge log"
  ON public.admin_nudge_log FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid()));

CREATE POLICY "Super admins can insert nudges"
  ON public.admin_nudge_log FOR INSERT
  TO authenticated
  WITH CHECK (
    admin_user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid())
  );