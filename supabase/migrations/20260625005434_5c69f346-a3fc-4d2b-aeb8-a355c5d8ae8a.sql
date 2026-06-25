
CREATE TABLE IF NOT EXISTS public.cupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  loja_id uuid REFERENCES public.lojas(id) ON DELETE CASCADE,
  nome text NOT NULL,
  codigo text NOT NULL,
  trigger_type text NOT NULL CHECK (trigger_type IN ('birthday','first_purchase','reactivation','vip','fixed_date','manual')),
  discount_type text NOT NULL CHECK (discount_type IN ('percentage','fixed')),
  discount_value numeric NOT NULL,
  min_purchase numeric DEFAULT 0,
  validity_days integer,
  validity_date date,
  usage_limit integer,
  usage_count integer DEFAULT 0,
  channel text DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp','email','both')),
  message text,
  status text DEFAULT 'active' CHECK (status IN ('active','paused','expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, codigo)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.cupons TO authenticated;
GRANT ALL ON public.cupons TO service_role;
ALTER TABLE public.cupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_members_manage_cupons" ON public.cupons
  FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));

CREATE TRIGGER trg_cupons_updated_at BEFORE UPDATE ON public.cupons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.cupom_usos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  cupom_id uuid NOT NULL REFERENCES public.cupons(id) ON DELETE CASCADE,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  venda_id uuid REFERENCES public.vendas(id) ON DELETE SET NULL,
  discount_amount numeric NOT NULL,
  used_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.cupom_usos TO authenticated;
GRANT ALL ON public.cupom_usos TO service_role;
ALTER TABLE public.cupom_usos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_members_manage_cupom_usos" ON public.cupom_usos
  FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_cupons_tenant ON public.cupons(tenant_id);
CREATE INDEX IF NOT EXISTS idx_cupons_codigo ON public.cupons(tenant_id, codigo);
CREATE INDEX IF NOT EXISTS idx_cupom_usos_tenant ON public.cupom_usos(tenant_id);
CREATE INDEX IF NOT EXISTS idx_cupom_usos_used_at ON public.cupom_usos(tenant_id, used_at DESC);
