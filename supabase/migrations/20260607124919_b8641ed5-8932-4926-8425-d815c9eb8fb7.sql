
-- 1) login_failures: restringir a service_role
DROP POLICY IF EXISTS internal_manage_login_failures ON public.login_failures;
CREATE POLICY login_failures_service_only ON public.login_failures
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 2) public_rate_limits: restringir a service_role
DROP POLICY IF EXISTS internal_manage_rate_limits ON public.public_rate_limits;
CREATE POLICY rate_limits_service_only ON public.public_rate_limits
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 3) my_tenant_id: ordenação determinística
CREATE OR REPLACE FUNCTION public.my_tenant_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tenant_id FROM public.tenant_members
  WHERE user_id = auth.uid()
  ORDER BY created_at ASC NULLS LAST, tenant_id ASC
  LIMIT 1;
$$;

-- 4) audit_logs / app_errors: restringir INSERT a service_role
DROP POLICY IF EXISTS audit_insert_system ON public.audit_logs;
CREATE POLICY audit_insert_service_only ON public.audit_logs
  FOR INSERT TO service_role WITH CHECK (true);

DROP POLICY IF EXISTS errors_insert_system ON public.app_errors;
CREATE POLICY errors_insert_service_only ON public.app_errors
  FOR INSERT TO service_role WITH CHECK (true);

-- 5) waitlist: validação mínima de campos
DO $$
DECLARE polname text;
BEGIN
  SELECT policyname INTO polname FROM pg_policies
   WHERE schemaname='public' AND tablename='waitlist' AND cmd='INSERT' LIMIT 1;
  IF polname IS NOT NULL THEN
    EXECUTE format('DROP POLICY %I ON public.waitlist', polname);
  END IF;
END $$;

CREATE POLICY waitlist_public_insert ON public.waitlist
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    email IS NOT NULL AND length(trim(email)) > 3 AND email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  );
