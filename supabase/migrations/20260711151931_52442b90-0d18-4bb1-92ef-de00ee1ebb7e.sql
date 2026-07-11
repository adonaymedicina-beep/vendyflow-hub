-- V-31: RPC única para contexto do layout /app (elimina waterfall de 4 queries).
CREATE OR REPLACE FUNCTION public.get_app_context()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _is_platform_admin boolean;
  _tenant_id uuid;
  _role text;
  _trial_ends_at timestamptz;
  _sub_status text;
  _sub_current_period_end timestamptz;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('authenticated', false);
  END IF;

  SELECT EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = _uid)
    INTO _is_platform_admin;

  SELECT tm.tenant_id, tm.role
    INTO _tenant_id, _role
    FROM public.tenant_members tm
    WHERE tm.user_id = _uid AND tm.ativo = true
    ORDER BY tm.created_at ASC
    LIMIT 1;

  IF _tenant_id IS NOT NULL THEN
    SELECT t.trial_ends_at INTO _trial_ends_at
      FROM public.tenants t WHERE t.id = _tenant_id;

    SELECT s.status, s.current_period_end
      INTO _sub_status, _sub_current_period_end
      FROM public.subscriptions s
      WHERE s.tenant_id = _tenant_id
      ORDER BY s.created_at DESC
      LIMIT 1;
  END IF;

  RETURN jsonb_build_object(
    'authenticated', true,
    'user_id', _uid,
    'is_platform_admin', _is_platform_admin,
    'tenant_id', _tenant_id,
    'role', _role,
    'trial_ends_at', _trial_ends_at,
    'subscription_status', _sub_status,
    'current_period_end', _sub_current_period_end
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_app_context() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_app_context() TO authenticated;