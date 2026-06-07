
-- 1. Adicionar data de cancelamento se não existir
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tenants' AND column_name='canceled_at') THEN
    ALTER TABLE public.tenants ADD COLUMN canceled_at TIMESTAMP WITH TIME ZONE;
  END IF;
END $$;

-- 2. Função para processar o ciclo de vida dos dados (Purge)
CREATE OR REPLACE FUNCTION public.process_tenant_lifecycle() 
RETURNS void AS $$
DECLARE
    tenant_record RECORD;
    table_record RECORD;
BEGIN
    -- LOOP pelos tenants cancelados há mais de 30 dias (Purge Permanente)
    FOR tenant_record IN 
        SELECT id, store_name 
        FROM public.tenants 
        WHERE status = 'canceled' 
        AND canceled_at <= now() - INTERVAL '30 days'
    LOOP
        -- Registrar início da purga nos logs de auditoria
        INSERT INTO public.audit_logs (tenant_id, action, target_table, details)
        VALUES (tenant_record.id, 'PURGE_STARTED', 'tenants', jsonb_build_object('reason', 'Permanent purge after 30 days of cancellation', 'store_name', tenant_record.store_name));

        -- O isolamento RLS e as FKs com ON DELETE CASCADE devem cuidar da maioria dos dados.
        -- No entanto, forçamos a limpeza de tabelas que podem não estar vinculadas diretamente por CASCADE se necessário.
        -- Como o Vendy360 usa tenant_id em todas as tabelas:
        
        DELETE FROM public.tenants WHERE id = tenant_record.id;

        -- Nota: Registramos no log global de sistema se houver uma tabela de logs de sistema sem RLS vinculada ao tenant
        -- (A maioria das tabelas será limpa pelo DELETE CASCADE no tenant_id)
    END LOOP;

    -- Avisos Críticos (25 dias após cancelamento)
    FOR tenant_record IN 
        SELECT id, store_name, whatsapp_phone
        FROM public.tenants 
        WHERE status = 'canceled' 
        AND canceled_at <= now() - INTERVAL '25 days'
        AND canceled_at > now() - INTERVAL '26 days'
    LOOP
        -- Inserir na fila de mensagens para o LuBot/Z-API enviar o aviso de 5 dias
        INSERT INTO public.fila_mensagens (tenant_id, telefone, mensagem, status)
        VALUES (
            tenant_record.id, 
            tenant_record.whatsapp_phone, 
            '⚠️ AVISO CRÍTICO: Seus dados na Vendy360 serão apagados permanentemente em 5 dias. Para evitar a perda total de informações, reative sua assinatura agora.',
            'pending'
        );
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Criar uma Edge Function ou Cron Job (via pg_cron se disponível ou via gatilho de tempo)
-- Como estamos no ambiente Lovable/Supabase, costumamos usar pg_cron para tarefas diárias.
SELECT cron.schedule('tenant-data-purge', '30 03 * * *', 'SELECT public.process_tenant_lifecycle()');

-- 4. Garantir que as permissões estão corretas
GRANT EXECUTE ON FUNCTION public.process_tenant_lifecycle() TO service_role;
