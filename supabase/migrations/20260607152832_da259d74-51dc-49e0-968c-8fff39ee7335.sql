-- Add multi_loja feature flag to tenants if not exists
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS features JSONB DEFAULT '{"multi_loja": false}'::jsonb;

-- Inventory Transfer Table
CREATE TABLE IF NOT EXISTS public.transferencias_estoque (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id),
    loja_origem_id UUID NOT NULL REFERENCES public.lojas(id),
    loja_destino_id UUID NOT NULL REFERENCES public.lojas(id),
    produto_id UUID NOT NULL REFERENCES public.produtos(id),
    quantidade NUMERIC NOT NULL CHECK (quantidade > 0),
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'enviado', 'concluido', 'cancelado')),
    responsavel_id UUID REFERENCES auth.users(id),
    observacoes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Audit Trail for Stock Changes
CREATE TABLE IF NOT EXISTS public.auditoria_estoque (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id),
    loja_id UUID NOT NULL REFERENCES public.lojas(id),
    produto_id UUID NOT NULL REFERENCES public.produtos(id),
    tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida', 'transferencia', 'ajuste')),
    quantidade NUMERIC NOT NULL,
    saldo_anterior NUMERIC NOT NULL,
    saldo_posterior NUMERIC NOT NULL,
    referencia_id UUID, -- ID da venda, transferência ou ajuste
    usuario_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transferencias_estoque TO authenticated;
GRANT ALL ON public.transferencias_estoque TO service_role;
GRANT SELECT, INSERT ON public.auditoria_estoque TO authenticated;
GRANT ALL ON public.auditoria_estoque TO service_role;

-- RLS
ALTER TABLE public.transferencias_estoque ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auditoria_estoque ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage transfers for their tenant" ON public.transferencias_estoque
    FOR ALL USING (tenant_id IN (SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()));

CREATE POLICY "Users can view audit trail for their tenant" ON public.auditoria_estoque
    FOR SELECT USING (tenant_id IN (SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()));

CREATE POLICY "Users can insert audit logs for their tenant" ON public.auditoria_estoque
    FOR INSERT WITH CHECK (tenant_id IN (SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()));
