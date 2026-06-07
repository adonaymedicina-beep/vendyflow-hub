-- Taxas de Maquininhas
CREATE TABLE public.maquininhas_taxas (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES auth.users,
    nome TEXT NOT NULL,
    debito_taxa DECIMAL(5,2) DEFAULT 0,
    credito_avista_taxa DECIMAL(5,2) DEFAULT 0,
    credito_parcelado_taxa JSONB DEFAULT '{}', -- Ex: {"2": 1.5, "3": 2.0}
    pix_taxa DECIMAL(5,2) DEFAULT 0,
    ativa BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.maquininhas_taxas TO authenticated;
GRANT ALL ON public.maquininhas_taxas TO service_role;
ALTER TABLE public.maquininhas_taxas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own machine rates" ON public.maquininhas_taxas FOR ALL USING (auth.uid() = tenant_id) WITH CHECK (auth.uid() = tenant_id);

-- Metas da Loja
CREATE TABLE public.metas_loja (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES auth.users,
    loja_id UUID NOT NULL, -- Referência lógica se houver múltiplas lojas
    mes INTEGER NOT NULL,
    ano INTEGER NOT NULL,
    valor_meta INTEGER NOT NULL, -- Valor em centavos
    valor_realizado INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(tenant_id, loja_id, mes, ano)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.metas_loja TO authenticated;
GRANT ALL ON public.metas_loja TO service_role;
ALTER TABLE public.metas_loja ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage store goals" ON public.metas_loja FOR ALL USING (auth.uid() = tenant_id) WITH CHECK (auth.uid() = tenant_id);

-- Metas dos Vendedores
CREATE TABLE public.metas_vendedores (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES auth.users,
    vendedor_id UUID NOT NULL,
    mes INTEGER NOT NULL,
    ano INTEGER NOT NULL,
    valor_meta INTEGER NOT NULL,
    valor_realizado INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(tenant_id, vendedor_id, mes, ano)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.metas_vendedores TO authenticated;
GRANT ALL ON public.metas_vendedores TO service_role;
ALTER TABLE public.metas_vendedores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage seller goals" ON public.metas_vendedores FOR ALL USING (auth.uid() = tenant_id) WITH CHECK (auth.uid() = tenant_id);

-- Parcelas de Crediário
CREATE TABLE public.parcelas_crediario (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES auth.users,
    venda_id UUID NOT NULL REFERENCES public.vendas(id),
    cliente_id UUID NOT NULL,
    numero_parcela INTEGER NOT NULL,
    valor INTEGER NOT NULL,
    data_vencimento DATE NOT NULL,
    data_pagamento TIMESTAMP WITH TIME ZONE,
    status TEXT DEFAULT 'pendente', -- pendente, pago, vencido, cancelado
    link_boleto TEXT,
    asaas_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.parcelas_crediario TO authenticated;
GRANT ALL ON public.parcelas_crediario TO service_role;
ALTER TABLE public.parcelas_crediario ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage installments" ON public.parcelas_crediario FOR ALL USING (auth.uid() = tenant_id) WITH CHECK (auth.uid() = tenant_id);

-- Adicionar colunas necessárias em comissoes se não existirem
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='comissoes' AND column_name='paga') THEN
        ALTER TABLE public.comissoes ADD COLUMN paga BOOLEAN DEFAULT false;
        ALTER TABLE public.comissoes ADD COLUMN data_pagamento TIMESTAMP WITH TIME ZONE;
    END IF;
END $$;

-- Função de Cancelamento de Venda Completo
CREATE OR REPLACE FUNCTION public.cancelar_venda_completo(p_venda_id UUID)
RETURNS VOID AS $$
DECLARE
    v_venda RECORD;
    v_item RECORD;
BEGIN
    -- 1. Obter dados da venda
    SELECT * INTO v_venda FROM public.vendas WHERE id = p_venda_id;
    
    IF v_venda.status = 'cancelada' THEN
        RETURN;
    END IF;

    -- 2. Reverter Estoque
    FOR v_item IN SELECT * FROM public.venda_itens WHERE venda_id = p_venda_id LOOP
        UPDATE public.produto_variantes 
        SET estoque = estoque + v_item.quantidade 
        WHERE id = v_item.variante_id;
    END LOOP;

    -- 3. Reverter Caixa (Se houver lançamento vinculado)
    UPDATE public.lancamentos_financeiros 
    SET status = 'cancelado', updated_at = now()
    WHERE venda_id = p_venda_id;

    -- 4. Reverter Comissões
    UPDATE public.comissoes 
    SET status = 'cancelada' 
    WHERE venda_id = p_venda_id AND NOT paga;

    -- 5. Reverter Metas
    UPDATE public.metas_loja 
    SET valor_realizado = valor_realizado - v_venda.total
    WHERE loja_id = v_venda.loja_id 
    AND mes = EXTRACT(MONTH FROM v_venda.created_at)
    AND ano = EXTRACT(YEAR FROM v_venda.created_at);

    UPDATE public.metas_vendedores 
    SET valor_realizado = valor_realizado - v_venda.total
    WHERE vendedor_id = v_venda.vendedor_id 
    AND mes = EXTRACT(MONTH FROM v_venda.created_at)
    AND ano = EXTRACT(YEAR FROM v_venda.created_at);

    -- 6. Reverter Fidelidade
    -- (Supõe que a função de estorno de fidelidade já existe ou será chamada aqui)
    UPDATE public.clientes 
    SET fidelidade_saldo = fidelidade_saldo - (
        SELECT COALESCE(SUM(valor), 0) 
        FROM public.extrato_fidelidade 
        WHERE venda_id = p_venda_id AND tipo = 'credito'
    ) + (
        SELECT COALESCE(SUM(valor), 0) 
        FROM public.extrato_fidelidade 
        WHERE venda_id = p_venda_id AND tipo = 'debito'
    )
    WHERE id = v_venda.cliente_id;

    -- 7. Cancelar Parcelas de Crediário
    UPDATE public.parcelas_crediario 
    SET status = 'cancelado' 
    WHERE venda_id = p_venda_id AND status = 'pendente';

    -- 8. Atualizar Status da Venda
    UPDATE public.vendas SET status = 'cancelada', updated_at = now() WHERE id = p_venda_id;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
