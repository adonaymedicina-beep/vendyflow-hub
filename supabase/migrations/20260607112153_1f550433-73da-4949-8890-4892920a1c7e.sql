-- EXTENSÕES E FUNÇÕES (Se não existirem)
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- TABELAS NOVAS (Que não apareceram no list anterior)
CREATE TABLE IF NOT EXISTS public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  referral_code text UNIQUE NOT NULL,
  referred_tenant_id uuid REFERENCES public.tenants(id),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','converted','rewarded','expired')),
  reward_months integer DEFAULT 1,
  referred_discount_pct integer DEFAULT 20,
  converted_at timestamptz,
  rewarded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  email text NOT NULL,
  whatsapp text,
  segmento text,
  notificado boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  actor_user_id uuid REFERENCES auth.users(id),
  action text NOT NULL,
  resource text,
  resource_id text,
  details jsonb,
  ip inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.app_errors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id),
  context text,
  message text NOT NULL,
  stack text,
  url text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.public_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip inet NOT NULL,
  action text NOT NULL,
  attempts integer NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now(),
  UNIQUE(ip, action)
);

CREATE TABLE IF NOT EXISTS public.login_failures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text,
  ip inet,
  user_agent text,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.security_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  details jsonb,
  ip inet,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.mfa_backup_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  code_hash text NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.migration_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('clientes','produtos','estoque')),
  status text NOT NULL DEFAULT 'pendente'
    CHECK (status IN ('pendente','processando','concluido','erro')),
  total_linhas integer DEFAULT 0,
  importadas integer DEFAULT 0,
  erros integer DEFAULT 0,
  arquivo_url text,
  mapeamento jsonb,
  relatorio jsonb,
  criado_por uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.migration_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES public.migration_jobs(id) ON DELETE CASCADE NOT NULL,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  linha integer,
  dados_originais jsonb,
  dados_mapeados jsonb,
  status text NOT NULL DEFAULT 'pendente'
    CHECK (status IN ('pendente','importado','erro')),
  erro_msg text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- GRANTS
GRANT ALL ON public.referrals TO service_role;
GRANT ALL ON public.waitlist TO service_role;
GRANT ALL ON public.audit_logs TO service_role;
GRANT ALL ON public.app_errors TO service_role;
GRANT ALL ON public.public_rate_limits TO service_role;
GRANT ALL ON public.login_failures TO service_role;
GRANT ALL ON public.security_events TO service_role;
GRANT ALL ON public.mfa_backup_codes TO service_role;
GRANT ALL ON public.migration_jobs TO service_role;
GRANT ALL ON public.migration_rows TO service_role;

GRANT SELECT, INSERT ON public.referrals TO authenticated;
GRANT INSERT ON public.waitlist TO anon, authenticated;
GRANT SELECT ON public.waitlist TO authenticated;
GRANT INSERT ON public.audit_logs TO anon, authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.migration_jobs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.migration_rows TO authenticated;

-- RLS
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_errors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_failures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mfa_backup_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.migration_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.migration_rows ENABLE ROW LEVEL SECURITY;

-- POLICIES
CREATE POLICY "isolamento_tenant_referrals" ON public.referrals FOR ALL USING (referrer_tenant_id = my_tenant_id());
CREATE POLICY "public_insert_waitlist" ON public.waitlist FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "superadmin_only_waitlist" ON public.waitlist FOR SELECT USING (is_superadmin());
CREATE POLICY "isolamento_tenant_audit" ON public.audit_logs FOR ALL USING (tenant_id = my_tenant_id() OR is_superadmin());
CREATE POLICY "isolamento_tenant_migration_jobs" ON public.migration_jobs FOR ALL USING (tenant_id = my_tenant_id());
CREATE POLICY "isolamento_tenant_migration_rows" ON public.migration_rows FOR ALL USING (tenant_id = my_tenant_id());

-- TRIGGERS
DROP TRIGGER IF EXISTS migration_jobs_upd ON public.migration_jobs;
CREATE TRIGGER migration_jobs_upd BEFORE UPDATE ON public.migration_jobs FOR EACH ROW EXECUTE FUNCTION set_updated_at();
