
REVOKE EXECUTE ON FUNCTION public.lu_is_tenant_member(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.lu_is_tenant_admin(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.lu_is_tenant_member(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.lu_is_tenant_admin(uuid) TO authenticated, service_role;
