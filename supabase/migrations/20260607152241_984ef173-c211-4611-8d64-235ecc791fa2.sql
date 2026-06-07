CREATE TYPE public.imposto_frequencia AS ENUM ('mensal', 'trimestral', 'anual');

CREATE TABLE public.impostos_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    descricao TEXT,
    frequencia public.imposto_frequencia DEFAULT 'mensal',
    vencimento_fixo INTEGER,
    alerta_dias INTEGER[] DEFAULT '{7, 3}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE public.impostos_vencimentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    imposto_id UUID REFERENCES public.impostos_config(id) ON DELETE SET NULL,
    nome_imposto TEXT NOT NULL,
    data_vencimento DATE NOT NULL,
    valor DECIMAL(12,2),
    competencia TEXT,
    status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'pago', 'atrasado')),
    pago_em TIMESTAMP WITH TIME ZONE,
    comprovante_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE public.alertas_impostos_historico (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    vencimento_id UUID REFERENCES public.impostos_vencimentos(id) ON DELETE CASCADE,
    tipo_alerta TEXT NOT NULL,
    destinatario TEXT NOT NULL,
    dias_antes INTEGER NOT NULL,
    enviado_em TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.impostos_config TO authenticated;
GRANT ALL ON public.impostos_config TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.impostos_vencimentos TO authenticated;
GRANT ALL ON public.impostos_vencimentos TO service_role;
GRANT SELECT, INSERT ON public.alertas_impostos_historico TO authenticated;
GRANT ALL ON public.alertas_impostos_historico TO service_role;

-- RLS
ALTER TABLE public.impostos_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.impostos_vencimentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alertas_impostos_historico ENABLE ROW LEVEL SECURITY;

-- Policies using tenant_members
CREATE POLICY "Tenants manage their own tax config" ON public.impostos_config 
    FOR ALL USING (tenant_id IN (SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()));

CREATE POLICY "Tenants manage their own tax due dates" ON public.impostos_vencimentos 
    FOR ALL USING (tenant_id IN (SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()));

CREATE POLICY "Tenants view alert history" ON public.alertas_impostos_historico 
    FOR SELECT USING (tenant_id IN (SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()));

-- Create defaults for new tenants
CREATE OR REPLACE FUNCTION public.seed_default_impostos(new_tenant_id UUID)
RETURNS VOID AS $$
BEGIN
    INSERT INTO public.impostos_config (tenant_id, nome, descricao, frequencia, vencimento_fixo, alerta_dias)
    VALUES 
    (new_tenant_id, 'DAS Simples Nacional', 'Documento de Arrecadação do Simples Nacional', 'mensal', 20, '{7, 3}'),
    (new_tenant_id, 'ISS', 'Imposto Sobre Serviços', 'mensal', 20, '{7, 3}'),
    (new_tenant_id, 'ICMS', 'Imposto sobre Circulação de Mercadorias e Serviços', 'mensal', 20, '{7, 3}'),
    (new_tenant_id, 'IRPJ', 'Imposto de Renda Pessoa Jurídica', 'trimestral', 30, '{15, 7}'),
    (new_tenant_id, 'CSLL', 'Contribuição Social sobre o Lucro Líquido', 'trimestral', 30, '{15, 7}'),
    (new_tenant_id, 'FGTS', 'Fundo de Garantia do Tempo de Serviço', 'mensal', 7, '{7, 3}'),
    (new_tenant_id, 'INSS Patronal', 'Previdência Social', 'mensal', 20, '{7, 3}'),
    (new_tenant_id, 'Certificado Digital', 'Renovação do certificado digital', 'anual', NULL, '{60, 30, 15}');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
