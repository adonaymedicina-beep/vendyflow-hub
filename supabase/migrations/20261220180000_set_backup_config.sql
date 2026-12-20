-- Preferências de backup do tenant (Configurações > Backups > Proteção).
CREATE OR REPLACE FUNCTION public.set_backup_config(_tenant uuid, _auto boolean, _aviso boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  UPDATE public.tenants
     SET settings = jsonb_set(coalesce(settings,'{}'::jsonb), '{backup}', jsonb_build_object('auto', coalesce(_auto,true), 'aviso_email', coalesce(_aviso,true)), true)
   WHERE id = _tenant;
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.set_backup_config(uuid,boolean,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_backup_config(uuid,boolean,boolean) TO authenticated;
