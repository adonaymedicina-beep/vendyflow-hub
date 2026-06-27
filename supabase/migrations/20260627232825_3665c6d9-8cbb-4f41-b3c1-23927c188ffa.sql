CREATE TABLE IF NOT EXISTS public.admin_followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  admin_user_id UUID NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('ligacao','whatsapp','email','reuniao')),
  descricao TEXT,
  agendado_para TIMESTAMPTZ NOT NULL,
  feito_em TIMESTAMPTZ,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_followups TO authenticated;
GRANT ALL ON public.admin_followups TO service_role;

ALTER TABLE public.admin_followups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins manage followups" ON public.admin_followups
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = auth.uid()));

CREATE INDEX IF NOT EXISTS admin_followups_agendado_idx ON public.admin_followups(agendado_para);
CREATE INDEX IF NOT EXISTS admin_followups_tenant_idx ON public.admin_followups(tenant_id);