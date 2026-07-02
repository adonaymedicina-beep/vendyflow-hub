
CREATE TABLE IF NOT EXISTS public.custos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  nome text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('fixo','variavel','cmv')),
  valor numeric(12,2) NOT NULL DEFAULT 0,
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_custos_tenant_tipo_ordem ON public.custos (tenant_id, tipo, ordem);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.custos TO authenticated;
GRANT ALL ON public.custos TO service_role;

ALTER TABLE public.custos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant management" ON public.custos
  FOR ALL
  USING (tenant_id IN (SELECT tenant_members.tenant_id FROM tenant_members WHERE tenant_members.user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.custos_touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_custos_updated_at
  BEFORE UPDATE ON public.custos
  FOR EACH ROW EXECUTE FUNCTION public.custos_touch_updated_at();
