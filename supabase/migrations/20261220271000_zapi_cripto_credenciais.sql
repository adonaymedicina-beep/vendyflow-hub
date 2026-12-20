-- pgcrypto vive no schema extensions; as funções tinham search_path só em public (criptografia quebrada).
CREATE OR REPLACE FUNCTION public.encrypt_sensitive_data(plain_text text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  RETURN encode(extensions.pgp_sym_encrypt(plain_text, public._get_encryption_key()), 'base64');
END $$;

CREATE OR REPLACE FUNCTION public.decrypt_sensitive_data(encrypted_text text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  RETURN extensions.pgp_sym_decrypt(decode(encrypted_text, 'base64'), public._get_encryption_key());
END $$;

REVOKE EXECUTE ON FUNCTION public.encrypt_sensitive_data(text), public.decrypt_sensitive_data(text), public._get_encryption_key() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.encrypt_sensitive_data(text), public.decrypt_sensitive_data(text) TO service_role;

CREATE OR REPLACE FUNCTION public.fn_zapi_credenciais(_tenant uuid DEFAULT NULL, _instance text DEFAULT NULL)
RETURNS TABLE(id uuid, tenant_id uuid, instance_id text, token text, client_token text, is_active boolean, ia_ativa boolean, modo text, conectado boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  RETURN QUERY
  SELECT z.id, z.tenant_id, z.instance_id,
         public.decrypt_sensitive_data(z.token), public.decrypt_sensitive_data(z.client_token),
         z.is_active, z.ia_ativa, z.modo::text, z.conectado
    FROM public.configuracoes_zapi z
   WHERE (_tenant IS NULL OR z.tenant_id = _tenant) AND (_instance IS NULL OR z.instance_id = _instance);
END $$;
REVOKE EXECUTE ON FUNCTION public.fn_zapi_credenciais(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_zapi_credenciais(uuid, text) TO service_role;
