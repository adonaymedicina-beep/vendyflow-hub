
-- Recria jobs pg_cron para ler service_role_key e edge_function_url do Vault
-- em vez de public.system_settings. Schedules, endpoints e bodies preservados.

-- 1) daily-system-backup (30 3 * * *) -> /manage-backups {"action":"backup-all"}
SELECT cron.unschedule('daily-system-backup');
SELECT cron.schedule('daily-system-backup', '30 3 * * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/manage-backups',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"action":"backup-all"}'::jsonb
  );
$cron$);

-- 2) boletos-alerts (0 8 * * *) -> /system-automations {"task":"boletos-alerts"}
SELECT cron.unschedule('boletos-alerts');
SELECT cron.schedule('boletos-alerts', '0 8 * * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"boletos-alerts"}'::jsonb
  );
$cron$);

-- 3) check-nps-send (0 7 * * *)
SELECT cron.unschedule('check-nps-send');
SELECT cron.schedule('check-nps-send', '0 7 * * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"check-nps-send"}'::jsonb
  );
$cron$);

-- 4) data-retention-warning (0 8 * * *)
SELECT cron.unschedule('data-retention-warning');
SELECT cron.schedule('data-retention-warning', '0 8 * * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"data-retention-warning"}'::jsonb
  );
$cron$);

-- 5) fiscal-alerts (0 7 * * *)
SELECT cron.unschedule('fiscal-alerts');
SELECT cron.schedule('fiscal-alerts', '0 7 * * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"fiscal-alerts"}'::jsonb
  );
$cron$);

-- 6) generate-insights (0 4 * * *)
SELECT cron.unschedule('generate-insights');
SELECT cron.schedule('generate-insights', '0 4 * * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"generate-insights"}'::jsonb
  );
$cron$);

-- 7) inactivity-alert (0 11 * * *)
SELECT cron.unschedule('inactivity-alert');
SELECT cron.schedule('inactivity-alert', '0 11 * * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"inactivity-alert"}'::jsonb
  );
$cron$);

-- 8) monthly-invoice (0 6 1 * *)
SELECT cron.unschedule('monthly-invoice');
SELECT cron.schedule('monthly-invoice', '0 6 1 * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"monthly-invoice"}'::jsonb
  );
$cron$);

-- 9) process-message-queue (* * * * *)
SELECT cron.unschedule('process-message-queue');
SELECT cron.schedule('process-message-queue', '* * * * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"process-message-queue"}'::jsonb
  );
$cron$);

-- 10) process-referrals (0 7 1 * *)
SELECT cron.unschedule('process-referrals');
SELECT cron.schedule('process-referrals', '0 7 1 * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"process-referrals"}'::jsonb
  );
$cron$);

-- 11) rh-aniversarios (30 7 * * *)
SELECT cron.unschedule('rh-aniversarios');
SELECT cron.schedule('rh-aniversarios', '30 7 * * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"rh-aniversarios"}'::jsonb
  );
$cron$);

-- 12) rh-ferias-vencendo (30 8 * * *)
SELECT cron.unschedule('rh-ferias-vencendo');
SELECT cron.schedule('rh-ferias-vencendo', '30 8 * * *', $cron$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
    ),
    body := '{"task":"rh-ferias-vencendo"}'::jsonb
  );
$cron$);

-- Remove o service_role_key da tabela pública — segredo não fica em public schema.
DELETE FROM public.system_settings WHERE key = 'service_role_key';
