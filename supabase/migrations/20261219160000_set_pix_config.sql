CREATE OR REPLACE FUNCTION public.set_pix_config(_tenant uuid, _chave text, _nome text, _cidade text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  UPDATE public.tenants SET settings = jsonb_set(coalesce(settings,'{}'::jsonb), '{pix}', jsonb_build_object('chave', trim(_chave), 'nome', trim(_nome), 'cidade', trim(_cidade)), true) WHERE id = _tenant;
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.set_pix_config(uuid,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_pix_config(uuid,text,text,text) TO authenticated;
