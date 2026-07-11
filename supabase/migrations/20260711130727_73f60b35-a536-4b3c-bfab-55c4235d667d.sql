
-- Add expiration + reason columns to existing admin_impersonation_log
ALTER TABLE public.admin_impersonation_log
  ADD COLUMN IF NOT EXISTS expires_em timestamptz,
  ADD COLUMN IF NOT EXISTS ended_reason text;

CREATE INDEX IF NOT EXISTS idx_impersonation_active
  ON public.admin_impersonation_log(admin_user_id, encerrado_em, expires_em);

GRANT SELECT ON public.admin_impersonation_log TO authenticated;
GRANT ALL ON public.admin_impersonation_log TO service_role;

-- Helper: returns the currently impersonated tenant for the caller (if any active, non-expired session)
CREATE OR REPLACE FUNCTION public.active_impersonation_tenant()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tenant_id FROM public.admin_impersonation_log
  WHERE admin_user_id = auth.uid()
    AND encerrado_em IS NULL
    AND expires_em IS NOT NULL
    AND expires_em > now()
  ORDER BY iniciado_em DESC
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_impersonating()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.active_impersonation_tenant() IS NOT NULL;
$$;

-- my_tenant_id: prefer active impersonation, else membership
CREATE OR REPLACE FUNCTION public.my_tenant_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    public.active_impersonation_tenant(),
    (SELECT tenant_id FROM public.tenant_members
      WHERE user_id = auth.uid() AND ativo = true
      ORDER BY created_at ASC NULLS LAST, tenant_id ASC
      LIMIT 1)
  );
$$;

-- my_role: 'readonly' when impersonating; else membership role
CREATE OR REPLACE FUNCTION public.my_role()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN public.is_impersonating() THEN 'readonly'
    ELSE (SELECT role FROM public.tenant_members
            WHERE user_id = auth.uid()
              AND tenant_id = public.my_tenant_id()
              AND ativo = true
            LIMIT 1)
  END;
$$;

-- Block writes during impersonation
CREATE OR REPLACE FUNCTION public.block_writes_during_impersonation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_impersonating() THEN
    RAISE EXCEPTION 'Escritas bloqueadas durante impersonation (read-only)' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Attach trigger to all public tables with tenant_id (except audit/log tables and admin control tables)
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT table_name FROM information_schema.columns
    WHERE table_schema='public'
      AND column_name='tenant_id'
      AND table_name NOT IN (
        'admin_impersonation_log','admin_audit_log','audit_logs',
        'tenant_members','tenants','security_events','app_errors',
        'backup_logs','contador_access_logs','portal_contador_acessos'
      )
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_block_writes_impersonation ON public.%I', r.table_name);
    EXECUTE format(
      'CREATE TRIGGER trg_block_writes_impersonation
         BEFORE INSERT OR UPDATE OR DELETE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.block_writes_during_impersonation()',
      r.table_name
    );
  END LOOP;
END $$;

-- RPC: start impersonation (called by edge function using service_role; but also usable by admin)
CREATE OR REPLACE FUNCTION public.start_impersonation(_target_tenant uuid, _duration_minutes int DEFAULT 30)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _session_id uuid;
  _is_admin boolean;
BEGIN
  SELECT EXISTS(SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid()) INTO _is_admin;
  IF NOT _is_admin THEN
    RAISE EXCEPTION 'Apenas platform admins podem impersonar' USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- End any existing active sessions for this admin
  UPDATE public.admin_impersonation_log
    SET encerrado_em = now(),
        duracao_segundos = EXTRACT(EPOCH FROM (now() - iniciado_em))::int,
        ended_reason = 'superseded'
  WHERE admin_user_id = auth.uid()
    AND encerrado_em IS NULL;

  INSERT INTO public.admin_impersonation_log
    (admin_user_id, tenant_id, iniciado_em, expires_em)
  VALUES
    (auth.uid(), _target_tenant, now(), now() + make_interval(mins => LEAST(GREATEST(_duration_minutes, 1), 120)))
  RETURNING id INTO _session_id;

  RETURN _session_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.end_impersonation(_reason text DEFAULT 'manual')
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _count int;
BEGIN
  UPDATE public.admin_impersonation_log
    SET encerrado_em = now(),
        duracao_segundos = EXTRACT(EPOCH FROM (now() - iniciado_em))::int,
        ended_reason = _reason
  WHERE admin_user_id = auth.uid()
    AND encerrado_em IS NULL;
  GET DIAGNOSTICS _count = ROW_COUNT;
  RETURN _count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.start_impersonation(uuid, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.end_impersonation(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.active_impersonation_tenant() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_impersonating() TO authenticated;
