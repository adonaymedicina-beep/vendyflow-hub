-- 1. Funções de Suporte para Automações

CREATE OR REPLACE FUNCTION public.check_trial_expiry() RETURNS void AS $$
BEGIN
    UPDATE public.tenants
    SET status = 'expired', 
        updated_at = now()
    WHERE trial_ends_at < now() 
      AND status = 'trial'
      AND trial_ends_at IS NOT NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.check_payment_due() RETURNS void AS $$
BEGIN
    UPDATE public.tenants
    SET status = 'past_due',
        updated_at = now()
    WHERE current_period_end < now() 
      AND status = 'active';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.auto_cancel_tenants() RETURNS void AS $$
BEGIN
    UPDATE public.tenants
    SET status = 'canceled',
        canceled_at = now(),
        updated_at = now()
    WHERE status = 'past_due' 
      AND current_period_end < (now() - interval '7 days');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.purge_canceled_data() RETURNS void AS $$
DECLARE
    _tenant_id uuid;
BEGIN
    FOR _tenant_id IN 
        SELECT id FROM public.tenants 
        WHERE status = 'canceled' 
          AND (canceled_at < (now() - interval '30 days') OR (updated_at < (now() - interval '30 days') AND canceled_at IS NULL))
    LOOP
        -- Soft delete ou purga completa? O usuário pediu purga permanente.
        DELETE FROM public.audit_logs WHERE tenant_id = _tenant_id;
        DELETE FROM public.vendas WHERE tenant_id = _tenant_id;
        DELETE FROM public.produtos WHERE tenant_id = _tenant_id;
        DELETE FROM public.clientes WHERE tenant_id = _tenant_id;
        DELETE FROM public.funcionarios WHERE tenant_id = _tenant_id;
        DELETE FROM public.tenants WHERE id = _tenant_id;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.recalculate_crm_rfv() RETURNS void AS $$
BEGIN
    WITH stats AS (
        SELECT 
            cliente_id,
            tenant_id,
            max(created_at) as ultima_compra,
            count(*) as freq,
            sum(total) as valor_total
        FROM public.vendas
        WHERE status = 'finalizada'
        GROUP BY cliente_id, tenant_id
    )
    UPDATE public.clientes c
    SET 
        rfv_score = (
            CASE 
                WHEN s.ultima_compra > (now() - interval '30 days') THEN 3
                WHEN s.ultima_compra > (now() - interval '90 days') THEN 2
                ELSE 1
            END +
            CASE 
                WHEN s.freq > 10 THEN 3
                WHEN s.freq > 3 THEN 2
                ELSE 1
            END +
            CASE 
                WHEN s.valor_total > 500000 THEN 3
                WHEN s.valor_total > 100000 THEN 2
                ELSE 1
            END
        ),
        updated_at = now()
    FROM stats s
    WHERE c.id = s.cliente_id AND c.tenant_id = s.tenant_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.process_estoque_inteligente() RETURNS void AS $$
BEGIN
    UPDATE public.produtos p
    SET tags = array_append(p.tags, 'giro_alto')
    WHERE p.id IN (
        SELECT iv.produto_id 
        FROM public.itens_venda iv 
        JOIN public.vendas v ON iv.venda_id = v.id 
        WHERE v.created_at > (now() - interval '30 days')
        GROUP BY iv.produto_id
        HAVING count(*) > 20
    ) AND NOT ('giro_alto' = ANY(p.tags));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Configuração de Crons

-- Função auxiliar para unschedule seguro
CREATE OR REPLACE FUNCTION public.safe_unschedule(job_name text) RETURNS void AS $$
BEGIN
    PERFORM cron.unschedule(job_name);
EXCEPTION 
    WHEN OTHERS THEN 
        NULL;
END;
$$ LANGUAGE plpgsql;

-- Unschedule seguro de todos os jobs que vamos criar
SELECT public.safe_unschedule('check-trial-expiry');
SELECT public.safe_unschedule('check-payment-due');
SELECT public.safe_unschedule('auto-cancel');
SELECT public.safe_unschedule('boletos-alerts');
SELECT public.safe_unschedule('fiscal-alerts');
SELECT public.safe_unschedule('purge-canceled-data');
SELECT public.safe_unschedule('data-retention-warning');
SELECT public.safe_unschedule('inactivity-alert');
SELECT public.safe_unschedule('recalculate-crm');
SELECT public.safe_unschedule('fn-estoque-inteligente');
SELECT public.safe_unschedule('generate-insights');
SELECT public.safe_unschedule('check-nps-send');
SELECT public.safe_unschedule('rh-aniversarios');
SELECT public.safe_unschedule('rh-ferias-vencendo');
SELECT public.safe_unschedule('monthly-invoice');
SELECT public.safe_unschedule('process-referrals');

-- Criação da tabela de configurações se não existir
CREATE TABLE IF NOT EXISTS public.system_settings (
    key text PRIMARY KEY,
    value text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Tentar preencher valores default se estiverem vazios (placeholder)
INSERT INTO public.system_settings (key, value) 
VALUES 
('edge_function_url', 'https://' || (SELECT split_part(current_setting('request.header.host', true), '.', 1)) || '.supabase.co/functions/v1'),
('service_role_key', 'PLACEHOLDER_SERVICE_ROLE_KEY')
ON CONFLICT (key) DO NOTHING;

-- Agendamentos
-- Usando macros para encurtar a chamada net.http_post
-- Nota: O URL final deve ser validado conforme o ambiente

-- 08:00 - Trial Expiry
SELECT cron.schedule('check-trial-expiry', '0 8 * * *', $$
    SELECT public.check_trial_expiry();
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "check-trial-expiry"}'::jsonb
    );
$$);

-- 09:00 - Payment Due
SELECT cron.schedule('check-payment-due', '0 9 * * *', $$
    SELECT public.check_payment_due();
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "check-payment-due"}'::jsonb
    );
$$);

-- 10:00 - Auto Cancel
SELECT cron.schedule('auto-cancel', '0 10 * * *', $$
    SELECT public.auto_cancel_tenants();
$$);

-- 02:00 - Purge Data
SELECT cron.schedule('purge-canceled-data', '0 2 * * *', $$
    SELECT public.purge_canceled_data();
$$);

-- 03:00 - Recalculate CRM
SELECT cron.schedule('recalculate-crm', '0 3 * * *', $$
    SELECT public.recalculate_crm_rfv();
$$);

-- 05:00 - Estoque Inteligente
SELECT cron.schedule('fn-estoque-inteligente', '0 5 * * *', $$
    SELECT public.process_estoque_inteligente();
$$);

-- 04:00 - Insights AI
SELECT cron.schedule('generate-insights', '0 4 * * *', $$
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "generate-insights"}'::jsonb
    );
$$);

-- 08:00 - Boletos Alerts
SELECT cron.schedule('boletos-alerts', '0 8 * * *', $$
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "boletos-alerts"}'::jsonb
    );
$$);

-- 11:00 - Inactivity Alert
SELECT cron.schedule('inactivity-alert', '0 11 * * *', $$
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "inactivity-alert"}'::jsonb
    );
$$);

-- 07:30 - RH Aniversários
SELECT cron.schedule('rh-aniversarios', '30 7 * * *', $$
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "rh-aniversarios"}'::jsonb
    );
$$);

-- 08:30 - RH Férias
SELECT cron.schedule('rh-ferias-vencendo', '30 8 * * *', $$
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "rh-ferias-vencendo"}'::jsonb
    );
$$);

-- 06:00 (Dia 1) - Monthly Invoice
SELECT cron.schedule('monthly-invoice', '0 6 1 * *', $$
    PERFORM net.http_post(
        url := (SELECT value FROM public.system_settings WHERE key = 'edge_function_url') || '/system-automations',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (SELECT value FROM public.system_settings WHERE key = 'service_role_key')),
        body := '{"task": "monthly-invoice"}'::jsonb
    );
$$);

GRANT ALL ON public.system_settings TO service_role;
