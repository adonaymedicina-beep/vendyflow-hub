CREATE OR REPLACE FUNCTION public.resolve_tenant_plan(_tenant_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH sub AS (
    SELECT plan
    FROM public.subscriptions
    WHERE tenant_id = _tenant_id
      AND (
        status IN ('active', 'trialing')
        OR (status = 'canceling' AND current_period_end IS NOT NULL AND current_period_end > now())
      )
    ORDER BY
      CASE lower(plan)
        WHEN 'emp' THEN 3
        WHEN 'empresarial' THEN 3
        WHEN 'pro' THEN 2
        WHEN 'profissional' THEN 2
        WHEN 'start' THEN 1
        WHEN 'starter' THEN 1
        ELSE 0
      END DESC,
      created_at DESC
    LIMIT 1
  )
  SELECT COALESCE(
    (SELECT CASE lower(plan)
              WHEN 'emp' THEN 'empresarial'
              WHEN 'empresarial' THEN 'empresarial'
              WHEN 'pro' THEN 'profissional'
              WHEN 'profissional' THEN 'profissional'
              WHEN 'start' THEN 'starter'
              WHEN 'starter' THEN 'starter'
              ELSE lower(plan)
            END
     FROM sub),
    (SELECT plan FROM public.tenants WHERE id = _tenant_id)
  );
$$;

GRANT EXECUTE ON FUNCTION public.resolve_tenant_plan(uuid) TO authenticated, anon, service_role;

CREATE OR REPLACE FUNCTION public.check_feature(_tenant_id uuid, _feature text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.feature_flags ff
    WHERE ff.plan = public.resolve_tenant_plan(_tenant_id)
      AND ff.feature = _feature
      AND ff.enabled = true
  );
$$;

CREATE OR REPLACE FUNCTION public.get_feature_limit(_tenant_id uuid, _feature text)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT ff.limit_value
  FROM public.feature_flags ff
  WHERE ff.plan = public.resolve_tenant_plan(_tenant_id)
    AND ff.feature = _feature
  LIMIT 1;
$$;