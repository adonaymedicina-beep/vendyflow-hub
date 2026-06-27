CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL,
  tipo_acao TEXT NOT NULL,
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
  descricao TEXT NOT NULL,
  payload JSONB,
  ip_address TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_log_criado ON public.admin_audit_log(criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_tipo ON public.admin_audit_log(tipo_acao);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_tenant ON public.admin_audit_log(tenant_id);

GRANT SELECT, INSERT ON public.admin_audit_log TO authenticated;
GRANT ALL ON public.admin_audit_log TO service_role;

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "superadmin_select" ON public.admin_audit_log
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid()));

CREATE POLICY "superadmin_insert" ON public.admin_audit_log
  FOR INSERT TO authenticated
  WITH CHECK (
    admin_user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid())
  );