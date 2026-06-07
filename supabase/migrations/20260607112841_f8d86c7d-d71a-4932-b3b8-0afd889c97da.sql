-- GARANTIR QUE RLS ESTÁ ATIVO EM TUDO
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lojas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.onboarding_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_errors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_failures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mfa_backup_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.migration_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.migration_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

-- LIMPAR POLICIES EXISTENTES PARA EVITAR CONFLITOS
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'public') 
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON ' || quote_ident(r.tablename);
    END LOOP;
END $$;

-- POLÍTICAS DE PLATAFORMA
CREATE POLICY "admins_read_own" ON public.platform_admins FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "tenants_read_own" ON public.tenants FOR SELECT USING (id = my_tenant_id() OR is_superadmin());
CREATE POLICY "tenants_update_own" ON public.tenants FOR UPDATE USING (id = my_tenant_id() OR is_superadmin());

CREATE POLICY "members_read_tenant" ON public.tenant_members FOR SELECT USING (tenant_id = my_tenant_id() OR is_superadmin());
CREATE POLICY "members_manage_admin" ON public.tenant_members FOR ALL USING (tenant_id = my_tenant_id() AND my_role() = 'admin');

-- POLÍTICAS DE TENANT (ISOLAMENTO TOTAL)
CREATE POLICY "lojas_isolation" ON public.lojas FOR ALL USING (tenant_id = my_tenant_id());
CREATE POLICY "subs_isolation" ON public.subscriptions FOR ALL USING (tenant_id = my_tenant_id());
CREATE POLICY "onboarding_isolation" ON public.onboarding_steps FOR ALL USING (tenant_id = my_tenant_id());
CREATE POLICY "migration_jobs_isolation" ON public.migration_jobs FOR ALL USING (tenant_id = my_tenant_id());
CREATE POLICY "migration_rows_isolation" ON public.migration_rows FOR ALL USING (tenant_id = my_tenant_id());
CREATE POLICY "referrals_isolation" ON public.referrals FOR ALL USING (referrer_tenant_id = my_tenant_id());

-- POLÍTICAS PÚBLICAS / SISTEMA
CREATE POLICY "feature_flags_read_all" ON public.feature_flags FOR SELECT USING (true);
CREATE POLICY "waitlist_insert_public" ON public.waitlist FOR INSERT WITH CHECK (true);
CREATE POLICY "waitlist_read_admin" ON public.waitlist FOR SELECT USING (is_superadmin());

CREATE POLICY "audit_insert_system" ON public.audit_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "audit_read_tenant" ON public.audit_logs FOR SELECT USING (tenant_id = my_tenant_id() OR is_superadmin());

CREATE POLICY "errors_insert_system" ON public.app_errors FOR INSERT WITH CHECK (true);
CREATE POLICY "errors_read_admin" ON public.app_errors FOR SELECT USING (is_superadmin());

CREATE POLICY "security_events_read_own" ON public.security_events FOR SELECT USING (user_id = auth.uid() OR is_superadmin());
CREATE POLICY "mfa_codes_read_own" ON public.mfa_backup_codes FOR SELECT USING (user_id = auth.uid());

-- RATE LIMITS E SEGURANÇA (INTERNAL USE)
CREATE POLICY "internal_manage_rate_limits" ON public.public_rate_limits FOR ALL USING (true);
CREATE POLICY "internal_manage_login_failures" ON public.login_failures FOR ALL USING (true);

-- GARANTIR GRANTS
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT SELECT ON public.feature_flags TO authenticated, anon;
GRANT ALL ON public.tenants TO authenticated;
GRANT ALL ON public.tenant_members TO authenticated;
GRANT ALL ON public.lojas TO authenticated;
GRANT ALL ON public.subscriptions TO authenticated;
GRANT ALL ON public.onboarding_steps TO authenticated;
GRANT INSERT ON public.audit_logs TO authenticated, anon;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT INSERT ON public.waitlist TO anon;
