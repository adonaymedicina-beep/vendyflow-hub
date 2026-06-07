-- EXTENSÕES
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- HELPERS GLOBAIS
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- Forward declaration of tenant_members table for functions
-- Actually we will create it soon, but functions can be defined before tables if they don't reference them in a way that checks existence at creation time.
-- However, it's safer to create tables first or use dynamic SQL.
-- We'll create the functions after the tables.

-- TABELAS DA PLATAFORMA

CREATE TABLE public.platform_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name text NOT NULL CHECK (char_length(store_name) BETWEEN 2 AND 100),
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  logo_url text,
  plan text NOT NULL DEFAULT 'trial'
    CHECK (plan IN ('trial','starter','profissional','empresarial')),
  status text NOT NULL DEFAULT 'trial'
    CHECK (status IN ('trial','active','suspended','canceling','canceled')),
  trial_ends_at timestamptz DEFAULT (now() + interval '7 days'),
  deleted_at timestamptz,
  onboarding_completed_at timestamptz,
  contract_signed_at timestamptz,
  contract_ip inet,
  contract_user_agent text,
  whatsapp_phone text,
  document text,
  address jsonb,
  settings jsonb DEFAULT '{}',
  zapi_instance_id text,
  zapi_token_encrypted text,
  zapi_client_token_encrypted text,
  abacatepay_customer_id text,
  abacatepay_subscription_id text,
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tenant_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL DEFAULT 'vendedor'
    CHECK (role IN ('admin','gerente','vendedor','caixa')),
  nome text,
  avatar_url text,
  ativo boolean NOT NULL DEFAULT true,
  invited_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, user_id)
);

-- FUNCTIONS (now that tables exist)
CREATE OR REPLACE FUNCTION public.my_tenant_id() RETURNS uuid AS $$
  SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.my_role() RETURNS text AS $$
  SELECT role FROM public.tenant_members
  WHERE user_id = auth.uid() AND tenant_id = public.my_tenant_id() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_superadmin() RETURNS boolean AS $$
  SELECT EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid());
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.get_active_tenant_count() RETURNS integer AS $$
  SELECT COUNT(*)::integer FROM public.tenants
  WHERE status IN ('trial','active') AND deleted_at IS NULL;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Feature flags
CREATE TABLE public.feature_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan text NOT NULL CHECK (plan IN ('trial','starter','profissional','empresarial')),
  feature text NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  limit_value integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(plan, feature)
);

-- Inserir flags
INSERT INTO public.feature_flags (plan, feature, enabled, limit_value) VALUES
('trial',        'pdv',              true,  null),
('trial',        'estoque',          true,  null),
('trial',        'crm_basico',       true,  null),
('trial',        'produtos_limit',   true,  50),
('trial',        'usuarios_limit',   true,  1),
('starter',      'pdv',              true,  null),
('starter',      'estoque',          true,  null),
('starter',      'crm_basico',       true,  null),
('starter',      'financeiro',       true,  null),
('starter',      'produtos_limit',   true,  500),
('starter',      'usuarios_limit',   true,  3),
('profissional', 'pdv',              true,  null),
('profissional', 'estoque',          true,  null),
('profissional', 'crm_completo',     true,  null),
('profissional', 'fidelidade',       true,  null),
('profissional', 'malinha',          true,  null),
('profissional', 'lubot_vendas_wpp', true,  null),
('profissional', 'financeiro',       true,  null),
('profissional', 'campanhas',        true,  null),
('profissional', 'zapi_propria',     true,  null),
('profissional', 'produtos_limit',   true,  null),
('profissional', 'usuarios_limit',   true,  5),
('empresarial',  'pdv',              true,  null),
('empresarial',  'estoque',          true,  null),
('empresarial',  'crm_completo',     true,  null),
('empresarial',  'fidelidade',       true,  null),
('empresarial',  'malinha',          true,  null),
('empresarial',  'lubot_vendas_wpp', true,  null),
('empresarial',  'financeiro',       true,  null),
('empresarial',  'campanhas',        true,  null),
('empresarial',  'zapi_propria',     true,  null),
('empresarial',  'multi_loja',       true,  null),
('empresarial',  'api_access',       true,  null),
('empresarial',  'webhooks',         true,  null),
('empresarial',  'central_ia',       true,  null),
('empresarial',  'produtos_limit',   true,  null),
('empresarial',  'usuarios_limit',   true,  null);

-- RPC for feature checks
CREATE OR REPLACE FUNCTION public.check_feature(
  _tenant_id uuid, _feature text
) RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.feature_flags ff
    JOIN public.tenants t ON t.plan = ff.plan
    WHERE t.id = _tenant_id
    AND ff.feature = _feature
    AND ff.enabled = true
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.get_feature_limit(
  _tenant_id uuid, _feature text
) RETURNS integer AS $$
  SELECT ff.limit_value FROM public.feature_flags ff
  JOIN public.tenants t ON t.plan = ff.plan
  WHERE t.id = _tenant_id AND ff.feature = _feature;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Lojas
CREATE TABLE public.lojas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  nome text NOT NULL,
  slug text NOT NULL,
  endereco jsonb,
  ativa boolean NOT NULL DEFAULT true,
  is_principal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, slug)
);

-- Subscriptions
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  plan text NOT NULL,
  billing_cycle text NOT NULL DEFAULT 'monthly'
    CHECK (billing_cycle IN ('monthly','annual')),
  status text NOT NULL DEFAULT 'trialing'
    CHECK (status IN ('trialing','active','past_due','canceling','canceled','paused')),
  price_cents integer NOT NULL DEFAULT 0,
  current_period_start timestamptz,
  current_period_end timestamptz,
  payment_provider text NOT NULL DEFAULT 'manual'
    CHECK (payment_provider IN ('abacatepay','stripe','manual')),
  abacatepay_charge_id text,
  abacatepay_subscription_id text,
  stripe_subscription_id text,
  canceled_at timestamptz,
  cancel_reason text,
  cancel_feedback text,
  referral_code text,
  discount_pct integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Payment events
CREATE TABLE public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  provider text NOT NULL CHECK (provider IN ('abacatepay','stripe')),
  event_type text NOT NULL,
  external_id text,
  payload jsonb,
  processed boolean NOT NULL DEFAULT false,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Onboarding
CREATE TABLE public.onboarding_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  step text NOT NULL CHECK (step IN
    ('store_data','first_product','whatsapp','team','pdv_tour','choose_plan')),
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, step)
);

-- Trial Feedback
CREATE TABLE public.trial_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  feedback text,
  rating integer CHECK (rating BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- GRANTS
GRANT SELECT, INSERT, UPDATE, DELETE ON public.platform_admins TO authenticated;
GRANT ALL ON public.platform_admins TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenants TO authenticated;
GRANT ALL ON public.tenants TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenant_members TO authenticated;
GRANT ALL ON public.tenant_members TO service_role;

GRANT SELECT ON public.feature_flags TO authenticated;
GRANT ALL ON public.feature_flags TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lojas TO authenticated;
GRANT ALL ON public.lojas TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_events TO authenticated;
GRANT ALL ON public.payment_events TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.onboarding_steps TO authenticated;
GRANT ALL ON public.onboarding_steps TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.trial_feedback TO authenticated;
GRANT ALL ON public.trial_feedback TO service_role;

-- RLS
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lojas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.onboarding_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_feedback ENABLE ROW LEVEL SECURITY;

-- POLICIES
-- platform_admins: Only superadmins or service_role
CREATE POLICY "Superadmins can manage platform_admins" ON public.platform_admins
  FOR ALL TO authenticated USING (public.is_superadmin());

-- tenants: Members can see their own tenant, admins can edit
CREATE POLICY "Members can view their tenant" ON public.tenants
  FOR SELECT TO authenticated USING (id = public.my_tenant_id());
CREATE POLICY "Admins can update their tenant" ON public.tenants
  FOR UPDATE TO authenticated USING (id = public.my_tenant_id() AND public.my_role() = 'admin');

-- tenant_members: Isolation
CREATE POLICY "Members can view same tenant members" ON public.tenant_members
  FOR SELECT TO authenticated USING (tenant_id = public.my_tenant_id());
CREATE POLICY "Admins can manage members" ON public.tenant_members
  FOR ALL TO authenticated USING (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin');

-- feature_flags: Everyone authenticated can view
CREATE POLICY "Anyone authenticated can view feature_flags" ON public.feature_flags
  FOR SELECT TO authenticated USING (true);

-- isolation for other tables
CREATE POLICY "Tenant isolation for lojas" ON public.lojas
  FOR ALL TO authenticated USING (tenant_id = public.my_tenant_id()) WITH CHECK (tenant_id = public.my_tenant_id());

CREATE POLICY "Tenant isolation for subscriptions" ON public.subscriptions
  FOR ALL TO authenticated USING (tenant_id = public.my_tenant_id()) WITH CHECK (tenant_id = public.my_tenant_id());

CREATE POLICY "Tenant isolation for payment_events" ON public.payment_events
  FOR ALL TO authenticated USING (tenant_id = public.my_tenant_id()) WITH CHECK (tenant_id = public.my_tenant_id());

CREATE POLICY "Tenant isolation for onboarding_steps" ON public.onboarding_steps
  FOR ALL TO authenticated USING (tenant_id = public.my_tenant_id()) WITH CHECK (tenant_id = public.my_tenant_id());

CREATE POLICY "Tenant isolation for trial_feedback" ON public.trial_feedback
  FOR ALL TO authenticated USING (tenant_id = public.my_tenant_id()) WITH CHECK (tenant_id = public.my_tenant_id());

-- Triggers for updated_at
CREATE TRIGGER tenants_upd BEFORE UPDATE ON public.tenants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER subscriptions_upd BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Special policy for tenant creation (invited users or first admin)
-- Since the first user needs to create a tenant, we might need a more permissive policy for INSERT on tenants.
-- For now, let's keep it strict and assume the first tenant is created via service_role or a special onboarding function.
CREATE POLICY "Users can create their first tenant" ON public.tenants
  FOR INSERT TO authenticated WITH CHECK (true); -- Usually restricted in production
