
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

DO $$
BEGIN
  PERFORM cron.unschedule('process-message-queue');
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

SELECT cron.schedule(
  'process-message-queue',
  '* * * * *',
  $$
    SELECT net.http_post(
      url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')
      ),
      body := '{"task":"process-message-queue"}'::jsonb
    );
  $$
);

CREATE INDEX IF NOT EXISTS idx_fila_mensagens_pendentes
  ON public.fila_mensagens (status, agendado_para)
  WHERE status = 'pendente';
