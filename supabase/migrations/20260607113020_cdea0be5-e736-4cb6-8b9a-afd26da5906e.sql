CREATE TABLE IF NOT EXISTS public.plan_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan text NOT NULL CHECK (plan IN ('starter','profissional','empresarial')),
  billing_cycle text NOT NULL CHECK (billing_cycle IN ('monthly','annual')),
  price_cents integer NOT NULL,
  provider text NOT NULL DEFAULT 'abacatepay',
  external_plan_id text,
  ativo boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plan_prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "plan_prices_read_all" ON public.plan_prices FOR SELECT USING (true);

GRANT SELECT ON public.plan_prices TO anon, authenticated;
GRANT ALL ON public.plan_prices TO service_role;

-- INSERIR PREÇOS REAIS
INSERT INTO public.plan_prices (plan, billing_cycle, price_cents, provider) VALUES
('starter',      'monthly', 12990, 'abacatepay'),
('profissional', 'monthly', 18990, 'abacatepay'),
('empresarial',  'monthly', 29790, 'abacatepay'),
('starter',      'annual',  129890, 'abacatepay'),
('profissional', 'annual',  189890, 'abacatepay'),
('empresarial',  'annual',  297890, 'abacatepay')
ON CONFLICT DO NOTHING;
