-- Segredos que os jobs do pg_cron e as funções do banco leem do Vault.
-- Rode no SQL Editor do projeto NOVO (Supabase → SQL Editor), depois de aplicar as migrations.
-- Troque os valores entre < > pelos do projeto novo.

-- URL base das Edge Functions do projeto novo (SEM barra no final)
SELECT vault.create_secret('https://<REF_DO_PROJETO_NOVO>.supabase.co/functions/v1', 'edge_function_url');

-- service_role do projeto novo (Settings → API → service_role)
SELECT vault.create_secret('<SERVICE_ROLE_KEY_NOVA>', 'service_role_key');
SELECT vault.create_secret('<SERVICE_ROLE_KEY_NOVA>', 'email_queue_service_role_key');

-- 'app_encryption_key' já é criada pelas migrations com o valor padrão do projeto.
-- ATENÇÃO: se no projeto ANTIGO esse valor foi trocado, o novo precisa ter o MESMO valor,
-- senão dados criptografados (credenciais Z-API, certificado A1 etc.) ficam ilegíveis.
-- Para conferir no ANTIGO:
--   SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'app_encryption_key';
-- Para ajustar no NOVO (só se os valores forem diferentes):
--   SELECT vault.update_secret(
--     (SELECT id FROM vault.secrets WHERE name = 'app_encryption_key'),
--     '<VALOR_DO_ANTIGO>');

-- Conferência: deve listar os 4 nomes
SELECT name FROM vault.secrets
WHERE name IN ('edge_function_url','service_role_key','email_queue_service_role_key','app_encryption_key')
ORDER BY name;
