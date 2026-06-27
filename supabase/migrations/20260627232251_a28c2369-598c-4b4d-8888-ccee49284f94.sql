CREATE TABLE IF NOT EXISTS public.admin_impersonation_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  iniciado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  encerrado_em TIMESTAMPTZ,
  duracao_segundos INT
);

CREATE INDEX IF NOT EXISTS idx_imp_log_iniciado ON public.admin_impersonation_log (iniciado_em DESC);
CREATE INDEX IF NOT EXISTS idx_imp_log_admin ON public.admin_impersonation_log (admin_user_id);
CREATE INDEX IF NOT EXISTS idx_imp_log_tenant ON public.admin_impersonation_log (tenant_id);

GRANT SELECT, INSERT, UPDATE ON public.admin_impersonation_log TO authenticated;
GRANT ALL ON public.admin_impersonation_log TO service_role;

ALTER TABLE public.admin_impersonation_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Superadmin select impersonation log"
  ON public.admin_impersonation_log FOR SELECT
  TO authenticated
  USING (public.is_superadmin());

CREATE POLICY "Superadmin insert impersonation log"
  ON public.admin_impersonation_log FOR INSERT
  TO authenticated
  WITH CHECK (public.is_superadmin() AND admin_user_id = auth.uid());

CREATE POLICY "Superadmin update own impersonation log"
  ON public.admin_impersonation_log FOR UPDATE
  TO authenticated
  USING (public.is_superadmin() AND admin_user_id = auth.uid())
  WITH CHECK (public.is_superadmin() AND admin_user_id = auth.uid());
