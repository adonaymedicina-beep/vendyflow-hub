
-- 1. Garantir extensão do Vault
CREATE EXTENSION IF NOT EXISTS supabase_vault WITH SCHEMA vault;

-- 2. Inserir a chave no Vault (mesmo valor anterior para preservar dados existentes)
DO $$
DECLARE
  _exists boolean;
BEGIN
  SELECT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'app_encryption_key') INTO _exists;
  IF NOT _exists THEN
    PERFORM vault.create_secret('VENDY360_SECRET_KEY_PROD', 'app_encryption_key', 'Chave simétrica para criptografar dados sensíveis (tokens Z-API, etc).');
  END IF;
END $$;

-- 3. Helper privado para obter a chave (apenas execução interna; bloqueado para roles públicas)
CREATE OR REPLACE FUNCTION public._get_encryption_key()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, vault
AS $$
DECLARE
  _key text;
BEGIN
  SELECT decrypted_secret INTO _key
  FROM vault.decrypted_secrets
  WHERE name = 'app_encryption_key'
  LIMIT 1;

  IF _key IS NULL THEN
    RAISE EXCEPTION 'Chave de criptografia não configurada no Vault';
  END IF;

  RETURN _key;
END;
$$;

REVOKE ALL ON FUNCTION public._get_encryption_key() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._get_encryption_key() TO service_role;

-- 4. Atualizar funções de cripto para usar o Vault
CREATE OR REPLACE FUNCTION public.encrypt_sensitive_data(plain_text text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN pgp_sym_encrypt(plain_text, public._get_encryption_key())::text;
END;
$$;

CREATE OR REPLACE FUNCTION public.decrypt_sensitive_data(encrypted_text text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN pgp_sym_decrypt(encrypted_text::bytea, public._get_encryption_key());
END;
$$;
