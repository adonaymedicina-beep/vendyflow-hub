-- 1. Extensões
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Criptografia
CREATE OR REPLACE FUNCTION public.encrypt_sensitive_data(plain_text text)
RETURNS text AS $$
BEGIN
    RETURN pgp_sym_encrypt(plain_text, 'VENDY360_SECRET_KEY_PROD')::text;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.decrypt_sensitive_data(encrypted_text text)
RETURNS text AS $$
BEGIN
    RETURN pgp_sym_decrypt(encrypted_text::bytea, 'VENDY360_SECRET_KEY_PROD');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para configuracoes_zapi
CREATE OR REPLACE FUNCTION public.fn_encrypt_zapi_tokens()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.token IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.token <> OLD.token) THEN
        NEW.token = public.encrypt_sensitive_data(NEW.token);
    END IF;
    IF NEW.client_token IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.client_token <> OLD.client_token) THEN
        NEW.client_token = public.encrypt_sensitive_data(NEW.client_token);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_encrypt_zapi_tokens ON public.configuracoes_zapi;
CREATE TRIGGER tr_encrypt_zapi_tokens
BEFORE INSERT OR UPDATE ON public.configuracoes_zapi
FOR EACH ROW EXECUTE FUNCTION public.fn_encrypt_zapi_tokens();

-- 3. Auditoria
CREATE OR REPLACE FUNCTION public.log_audit_action(
    p_tenant_id uuid,
    p_action text,
    p_resource text,
    p_resource_id text,
    p_details jsonb DEFAULT '{}'::jsonb
) RETURNS void AS $$
BEGIN
    INSERT INTO public.audit_logs (
        tenant_id,
        actor_user_id,
        action,
        resource,
        resource_id,
        details,
        ip,
        user_agent
    ) VALUES (
        p_tenant_id,
        auth.uid(),
        p_action,
        p_resource,
        p_resource_id,
        p_details,
        inet_client_addr(),
        current_setting('request.headers', true)::jsonb->>'user-agent'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Rate Limiting
CREATE OR REPLACE FUNCTION public.check_rate_limit(
    p_action text,
    p_max_attempts int,
    p_window_minutes int
) RETURNS boolean AS $$
DECLARE
    v_ip inet;
    v_attempts int;
BEGIN
    v_ip := inet_client_addr();
    
    DELETE FROM public.public_rate_limits 
    WHERE window_start < now() - (p_window_minutes || ' minutes')::interval;

    INSERT INTO public.public_rate_limits (ip, action, attempts, window_start)
    VALUES (v_ip, p_action, 1, now())
    ON CONFLICT (ip, action) DO UPDATE
    SET attempts = public_rate_limits.attempts + 1
    RETURNING attempts INTO v_attempts;

    RETURN v_attempts <= p_max_attempts;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. LGPD
CREATE OR REPLACE FUNCTION public.job_limpeza_lgpd()
RETURNS void AS $$
DECLARE
    v_tenant_id uuid;
BEGIN
    FOR v_tenant_id IN 
        SELECT id FROM public.tenants 
        WHERE status = 'canceled' 
        AND updated_at < now() - interval '30 days'
    LOOP
        INSERT INTO public.security_events (tenant_id, event_type, details)
        VALUES (v_tenant_id, 'DATA_PURGE_LGPD', 'Exclusão definitiva após 30 dias de cancelamento');
        DELETE FROM public.tenants WHERE id = v_tenant_id;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Portal do Contador (Read-only policies)
-- Já que is_contador() não recebe argumentos:
DO $$
BEGIN
    -- Vendas
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Contadores podem ler vendas') THEN
        CREATE POLICY "Contadores podem ler vendas" ON public.vendas FOR SELECT USING (public.is_contador());
    END IF;
    -- Produtos
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Contadores podem ler produtos') THEN
        CREATE POLICY "Contadores podem ler produtos" ON public.produtos FOR SELECT USING (public.is_contador());
    END IF;
    -- Lancamentos Financeiros
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Contadores podem ler financeiro') THEN
        CREATE POLICY "Contadores podem ler financeiro" ON public.lancamentos_financeiros FOR SELECT USING (public.is_contador());
    END IF;
END $$;

-- 7. RLS
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Permissões
GRANT EXECUTE ON FUNCTION public.log_audit_action TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit TO authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT SELECT ON public.security_events TO authenticated;
