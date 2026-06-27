
CREATE TABLE IF NOT EXISTS public.loja_custos_fixos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
  nome text NOT NULL,
  valor integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.loja_custos_fixos TO authenticated;
GRANT ALL ON public.loja_custos_fixos TO service_role;
ALTER TABLE public.loja_custos_fixos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_own_custos" ON public.loja_custos_fixos
  FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid() LIMIT 1))
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid() LIMIT 1));

CREATE TABLE IF NOT EXISTS public.loja_funcionamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
  dia_semana integer NOT NULL,
  ativo boolean DEFAULT true,
  peso numeric DEFAULT 1.0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(tenant_id, dia_semana)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.loja_funcionamento TO authenticated;
GRANT ALL ON public.loja_funcionamento TO service_role;
ALTER TABLE public.loja_funcionamento ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_own_funcionamento" ON public.loja_funcionamento
  FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid() LIMIT 1))
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid() LIMIT 1));
