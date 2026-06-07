-- Ensure lancamentos_financeiros is correct
ALTER TABLE IF EXISTS public.lancamentos_financeiros ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pendente';
ALTER TABLE IF EXISTS public.lancamentos_financeiros ADD COLUMN IF NOT EXISTS data_pagamento DATE;
ALTER TABLE IF EXISTS public.lancamentos_financeiros ADD COLUMN IF NOT EXISTS metodo_pagamento TEXT;
ALTER TABLE IF EXISTS public.lancamentos_financeiros ADD COLUMN IF NOT EXISTS venda_id UUID REFERENCES public.vendas(id);

-- Machine rates
CREATE TABLE IF NOT EXISTS public.financeiro_taxas_maquininhas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id),
    nome_maquininha TEXT NOT NULL,
    metodo TEXT NOT NULL, -- 'debito', 'credito_vista', 'credito_parcelado', 'pix'
    parcelas INTEGER DEFAULT 1,
    taxa_porcentagem DECIMAL(5,2) NOT NULL,
    taxa_fixa_centavos INTEGER DEFAULT 0,
    prazo_recebimento_dias INTEGER DEFAULT 1,
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Credit sales management (Crediário)
CREATE TABLE IF NOT EXISTS public.vendas_crediario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id),
    venda_id UUID NOT NULL REFERENCES public.vendas(id),
    cliente_id UUID REFERENCES public.clientes(id),
    numero_parcela INTEGER NOT NULL,
    total_parcelas INTEGER NOT NULL,
    valor_parcela BIGINT NOT NULL,
    data_vencimento DATE NOT NULL,
    data_pagamento DATE,
    valor_pago BIGINT,
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'pago', 'atrasado', 'renegociado')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Goals (Updated from metas_config if exists, or new)
CREATE TABLE IF NOT EXISTS public.financeiro_metas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id),
    referencia_mes_ano DATE NOT NULL,
    funcionario_id UUID REFERENCES public.funcionarios(id), -- Null for store goal
    valor_meta BIGINT NOT NULL,
    tipo TEXT NOT NULL DEFAULT 'vendas',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Cancellation log
CREATE TABLE IF NOT EXISTS public.vendas_cancelamentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id),
    venda_id UUID NOT NULL REFERENCES public.vendas(id),
    motivo TEXT,
    usuario_id UUID,
    data_cancelamento TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.financeiro_taxas_maquininhas TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendas_crediario TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.financeiro_metas TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendas_cancelamentos TO authenticated;
GRANT ALL ON public.financeiro_taxas_maquininhas TO service_role;
GRANT ALL ON public.vendas_crediario TO service_role;
GRANT ALL ON public.financeiro_metas TO service_role;
GRANT ALL ON public.vendas_cancelamentos TO service_role;

-- RLS
ALTER TABLE public.financeiro_taxas_maquininhas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendas_crediario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financeiro_metas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendas_cancelamentos ENABLE ROW LEVEL SECURITY;

-- Policies
DO $$ BEGIN
    CREATE POLICY "Tenant management" ON public.financeiro_taxas_maquininhas FOR ALL USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
    CREATE POLICY "Tenant management" ON public.vendas_crediario FOR ALL USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
    CREATE POLICY "Tenant management" ON public.financeiro_metas FOR ALL USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
    CREATE POLICY "Tenant management" ON public.vendas_cancelamentos FOR ALL USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));
    EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
