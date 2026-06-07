-- Habilitar extensão para busca textual otimizada
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Adicionar colunas de CRM na tabela de clientes
ALTER TABLE public.clientes 
ADD COLUMN IF NOT EXISTS score_rfv JSONB DEFAULT '{"r": 0, "f": 0, "v": 0}'::jsonb,
ADD COLUMN IF NOT EXISTS segmento TEXT DEFAULT 'novo', -- novo, recorrente, vip, premium, inativo, em_risco
ADD COLUMN IF NOT EXISTS previsao_recompra DATE,
ADD COLUMN IF NOT EXISTS inadimplente BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- Criar índices para busca textual otimizada
CREATE INDEX IF NOT EXISTS idx_clientes_nome_trgm ON public.clientes USING gin (nome gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_clientes_whatsapp_trgm ON public.clientes USING gin (whatsapp gin_trgm_ops);

-- Tabela de Interações (Timeline)
CREATE TABLE IF NOT EXISTS public.interacoes_cliente (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES public.lojas(id),
    cliente_id UUID REFERENCES public.clientes(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL, -- venda, mensagem, atendimento, nps, alerta
    descricao TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    criado_por UUID REFERENCES auth.users(id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.interacoes_cliente TO authenticated;
GRANT ALL ON public.interacoes_cliente TO service_role;
ALTER TABLE public.interacoes_cliente ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage interactions for their tenant" ON public.interacoes_cliente
    FOR ALL USING (tenant_id IN (SELECT id FROM lojas));

-- Tabela de Funil de Vendas (Kanban)
CREATE TABLE IF NOT EXISTS public.crm_funil_etapas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES public.lojas(id),
    nome TEXT NOT NULL,
    ordem INTEGER NOT NULL,
    cor TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.crm_funil_etapas TO authenticated;
GRANT ALL ON public.crm_funil_etapas TO service_role;
ALTER TABLE public.crm_funil_etapas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage funnel steps for their tenant" ON public.crm_funil_etapas
    FOR ALL USING (tenant_id IN (SELECT id FROM lojas));

CREATE TABLE IF NOT EXISTS public.crm_oportunidades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES public.lojas(id),
    cliente_id UUID REFERENCES public.clientes(id) ON DELETE CASCADE,
    etapa_id UUID REFERENCES public.crm_funil_etapas(id),
    titulo TEXT NOT NULL,
    valor_estimado INTEGER DEFAULT 0,
    descricao TEXT,
    prioridade TEXT DEFAULT 'media', -- baixa, media, alta
    data_fechamento_estimada DATE,
    status TEXT DEFAULT 'aberta', -- aberta, ganha, perdida
    vendedor_id UUID REFERENCES public.funcionarios(id),
    ordem_na_etapa INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.crm_oportunidades TO authenticated;
GRANT ALL ON public.crm_oportunidades TO service_role;
ALTER TABLE public.crm_oportunidades ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage opportunities for their tenant" ON public.crm_oportunidades
    FOR ALL USING (tenant_id IN (SELECT id FROM lojas));

-- Função para handle updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at_crm()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_crm_oportunidades_updated_at
    BEFORE UPDATE ON public.crm_oportunidades
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at_crm();

-- Inserir etapas padrão
INSERT INTO public.crm_funil_etapas (nome, ordem, cor)
VALUES 
    ('Prospecção', 1, '#94a3b8'),
    ('Contato', 2, '#60a5fa'),
    ('Proposta', 3, '#fbbf24'),
    ('Negociação', 4, '#f472b6'),
    ('Fechado', 5, '#10b981')
ON CONFLICT DO NOTHING;

-- Função para calcular RFV automaticamente
CREATE OR REPLACE FUNCTION public.calcular_rfv_cliente(p_cliente_id UUID)
RETURNS VOID AS $$
DECLARE
    v_recencia INTEGER;
    v_frequencia INTEGER;
    v_valor_total BIGINT;
    v_score_r INTEGER;
    v_score_f INTEGER;
    v_score_v INTEGER;
    v_segmento TEXT;
    v_ultima_compra TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Obter métricas base
    SELECT 
        EXTRACT(DAY FROM (now() - MAX(created_at)))::INTEGER,
        COUNT(id),
        SUM(total),
        MAX(created_at)
    INTO v_recencia, v_frequencia, v_valor_total, v_ultima_compra
    FROM public.vendas
    WHERE cliente_id = p_cliente_id AND status = 'finalizada';

    -- Se não houver vendas, recência é infinita
    IF v_recencia IS NULL THEN v_recencia := 999; END IF;
    IF v_frequencia IS NULL THEN v_frequencia := 0; END IF;
    IF v_valor_total IS NULL THEN v_valor_total := 0; END IF;

    -- Lógica simples de scoring (1-5)
    -- Recência (Menor é melhor)
    IF v_recencia < 30 THEN v_score_r := 5;
    ELSIF v_recencia < 60 THEN v_score_r := 4;
    ELSIF v_recencia < 90 THEN v_score_r := 3;
    ELSIF v_recencia < 120 THEN v_score_r := 2;
    ELSE v_score_r := 1;
    END IF;

    -- Frequência (Maior é melhor)
    IF v_frequencia > 10 THEN v_score_f := 5;
    ELSIF v_frequencia > 5 THEN v_score_f := 4;
    ELSIF v_frequencia > 3 THEN v_score_f := 3;
    ELSIF v_frequencia > 1 THEN v_score_f := 2;
    ELSE v_score_f := 1;
    END IF;

    -- Valor (Maior é melhor)
    IF v_valor_total > 500000 THEN v_score_v := 5;
    ELSIF v_valor_total > 200000 THEN v_score_v := 4;
    ELSIF v_valor_total > 100000 THEN v_score_v := 3;
    ELSIF v_valor_total > 50000 THEN v_score_v := 2;
    ELSE v_score_v := 1;
    END IF;

    -- Definir Segmento
    IF v_score_r >= 4 AND v_score_f >= 4 AND v_score_v >= 4 THEN v_segmento := 'VIP';
    ELSIF v_score_r >= 3 AND v_score_f >= 3 THEN v_segmento := 'recorrente';
    ELSIF v_score_r <= 2 THEN v_segmento := 'em_risco';
    ELSIF v_recencia > 180 THEN v_segmento := 'inativo';
    ELSE v_segmento := 'novo';
    END IF;

    -- Atualizar cliente
    UPDATE public.clientes
    SET 
        score_rfv = jsonb_build_object('r', v_score_r, 'f', v_score_f, 'v', v_score_v),
        segmento = v_segmento,
        total_compras = v_valor_total,
        vendas_count = v_frequencia,
        ultima_compra = v_ultima_compra,
        updated_at = now()
    WHERE id = p_cliente_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
