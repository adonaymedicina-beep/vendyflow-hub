-- Jobs faltantes ou ajustes

-- 07:00 - Fiscal Alerts
SELECT public.safe_unschedule('fiscal-alerts');
SELECT cron.schedule('fiscal-alerts', '0 7 * * *', $$
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "fiscal-alerts"}'::jsonb
    );
$$);

-- 07:00 - Check NPS Send
SELECT public.safe_unschedule('check-nps-send');
SELECT cron.schedule('check-nps-send', '0 7 * * *', $$
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "check-nps-send"}'::jsonb
    );
$$);

-- 03:30 - Backup Diário
-- Note: Já existia um job jobid:1, vamos garantir que está no horário correto
SELECT public.safe_unschedule('daily-system-backup');
SELECT cron.schedule('daily-system-backup', '30 3 * * *', $$
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/manage-backups',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"action": "backup-all"}'::jsonb
    );
$$);

-- 07:00 (Dia 1) - Process Referrals
SELECT public.safe_unschedule('process-referrals');
SELECT cron.schedule('process-referrals', '0 7 1 * *', $$
    -- Lógica de indicações pode ser SQL puro ou Edge Function
    -- Por enquanto chamamos automação para processar recompensas
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "process-referrals"}'::jsonb
    );
$$);

-- 08:00 - Data Retention Warning (Dia 25)
SELECT public.safe_unschedule('data-retention-warning');
SELECT cron.schedule('data-retention-warning', '0 8 * * *', $$
    -- Só dispara para tenants que estão no dia 25 pós-cancelamento
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "data-retention-warning"}'::jsonb
    );
$$);

-- Trigger para Notify Waitlist pós-cancelamento
CREATE OR REPLACE FUNCTION public.fn_notify_waitlist_on_cancel() RETURNS trigger AS $$
BEGIN
    IF NEW.status = 'canceled' AND OLD.status != 'canceled' THEN
        PERFORM net.http_post(
            url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
            headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
            body := jsonb_build_object('task', 'notify-waitlist', 'tenant_id', NEW.id)
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_notify_waitlist ON public.tenants;
CREATE TRIGGER tr_notify_waitlist
AFTER UPDATE ON public.tenants
FOR EACH ROW
EXECUTE FUNCTION public.fn_notify_waitlist_on_cancel();
