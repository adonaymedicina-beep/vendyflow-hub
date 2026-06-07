-- Tabela para rastrear passos do onboarding concluídos
CREATE TABLE IF NOT EXISTS public.onboarding_steps (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    step TEXT NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(tenant_id, step)
);

-- Habilitar RLS
ALTER TABLE public.onboarding_steps ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "Tenants can manage their own onboarding steps"
ON public.onboarding_steps FOR ALL
USING (tenant_id IN (SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()))
WITH CHECK (tenant_id IN (SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()));

-- Garantir permissões
GRANT SELECT, INSERT, UPDATE, DELETE ON public.onboarding_steps TO authenticated;
GRANT ALL ON public.onboarding_steps TO service_role;

-- Adicionar colunas necessárias na tabela tenants se não existirem
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'tenants' AND COLUMN_NAME = 'onboarding_completed_at') THEN
        ALTER TABLE public.tenants ADD COLUMN onboarding_completed_at TIMESTAMP WITH TIME ZONE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'tenants' AND COLUMN_NAME = 'trial_ends_at') THEN
        ALTER TABLE public.tenants ADD COLUMN trial_ends_at TIMESTAMP WITH TIME ZONE DEFAULT (now() + interval '7 days');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'tenants' AND COLUMN_NAME = 'zapi_instance_id') THEN
        ALTER TABLE public.tenants ADD COLUMN zapi_instance_id TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'tenants' AND COLUMN_NAME = 'zapi_token') THEN
        ALTER TABLE public.tenants ADD COLUMN zapi_token TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'tenants' AND COLUMN_NAME = 'zapi_connected_at') THEN
        ALTER TABLE public.tenants ADD COLUMN zapi_connected_at TIMESTAMP WITH TIME ZONE;
    END IF;
END $$;
