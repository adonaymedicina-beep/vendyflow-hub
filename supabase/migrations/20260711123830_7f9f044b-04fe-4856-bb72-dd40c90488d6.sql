CREATE OR REPLACE FUNCTION public.my_tenant_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tenant_id FROM public.tenant_members
  WHERE user_id = auth.uid()
    AND ativo = true
  ORDER BY created_at ASC NULLS LAST, tenant_id ASC
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.my_role()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.tenant_members
  WHERE user_id = auth.uid()
    AND tenant_id = public.my_tenant_id()
    AND ativo = true
  LIMIT 1;
$$;