-- Loyalty system configurations
CREATE TABLE public.configuracoes_fidelidade (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    loja_id UUID REFERENCES public.lojas(id),
    modo_fidelidade TEXT CHECK (modo_fidelidade IN ('pontos', 'cashback')) DEFAULT 'pontos',
    pontos_por_real NUMERIC(10,2) DEFAULT 1.00,
    cashback_percentual NUMERIC(5,2) DEFAULT 5.00,
    validade_dias INTEGER DEFAULT 365,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Loyalty levels
CREATE TABLE public.niveis_fidelidade (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    valor_minimo_acumulado NUMERIC(15,2) NOT NULL,
    beneficio_extra_percentual NUMERIC(5,2) DEFAULT 0.00,
    cor TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Loyalty statement
CREATE TABLE public.extrato_fidelidade (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id UUID NOT NULL REFERENCES public.clientes(id),
    venda_id UUID REFERENCES public.vendas(id),
    tipo TEXT CHECK (tipo IN ('credito', 'debito', 'estorno', 'expirado')),
    valor NUMERIC(15,2) NOT NULL,
    pontos NUMERIC(15,2),
    data_expiracao TIMESTAMP WITH TIME ZONE,
    descricao TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add loyalty columns to clientes
ALTER TABLE public.clientes 
ADD COLUMN IF NOT EXISTS saldo_fidelidade NUMERIC(15,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS total_acumulado_vendas NUMERIC(15,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS nivel_fidelidade_id UUID REFERENCES public.niveis_fidelidade(id);

-- Permissions
GRANT ALL ON public.configuracoes_fidelidade TO authenticated;
GRANT ALL ON public.configuracoes_fidelidade TO service_role;
GRANT ALL ON public.niveis_fidelidade TO authenticated;
GRANT ALL ON public.niveis_fidelidade TO service_role;
GRANT ALL ON public.extrato_fidelidade TO authenticated;
GRANT ALL ON public.extrato_fidelidade TO service_role;

ALTER TABLE public.configuracoes_fidelidade ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.niveis_fidelidade ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extrato_fidelidade ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated manage configurations" ON public.configuracoes_fidelidade FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated read levels" ON public.niveis_fidelidade FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated manage statement" ON public.extrato_fidelidade FOR ALL TO authenticated USING (true);

-- Function to update client level automatically
CREATE OR REPLACE FUNCTION public.fn_atualizar_nivel_cliente()
RETURNS TRIGGER AS $$
DECLARE
    v_nivel_id UUID;
BEGIN
    SELECT id INTO v_nivel_id
    FROM public.niveis_fidelidade
    WHERE NEW.total_acumulado_vendas >= valor_minimo_acumulado
    ORDER BY valor_minimo_acumulado DESC
    LIMIT 1;

    IF v_nivel_id IS DISTINCT FROM NEW.nivel_fidelidade_id THEN
        NEW.nivel_fidelidade_id := v_nivel_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_atualizar_nivel_cliente
BEFORE UPDATE OF total_acumulado_vendas ON public.clientes
FOR EACH ROW EXECUTE FUNCTION public.fn_atualizar_nivel_cliente();

-- Initial levels
INSERT INTO public.niveis_fidelidade (nome, valor_minimo_acumulado, cor) VALUES
('Bronze', 0, '#cd7f32'),
('Prata', 1000, '#c0c0c0'),
('Ouro', 5000, '#ffd700'),
('Diamante', 15000, '#b9f2ff');

-- Function to credit loyalty points/cashback after sale
CREATE OR REPLACE FUNCTION public.fn_processar_fidelidade_venda()
RETURNS TRIGGER AS $$
DECLARE
    v_config RECORD;
    v_valor_fidelidade NUMERIC;
    v_pontos NUMERIC;
    v_expiracao TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Get config for the store
    SELECT * INTO v_config FROM public.configuracoes_fidelidade WHERE loja_id = NEW.loja_id LIMIT 1;
    IF NOT FOUND THEN
        SELECT * INTO v_config FROM public.configuracoes_fidelidade WHERE loja_id IS NULL LIMIT 1;
    END IF;

    IF v_config IS NULL THEN RETURN NEW; END IF;

    v_expiracao := now() + (v_config.validade_dias || ' days')::INTERVAL;

    IF v_config.modo_fidelidade = 'pontos' THEN
        v_pontos := NEW.total * v_config.pontos_por_real;
        v_valor_fidelidade := v_pontos; -- Logic could differ, but using points as balance for now
    ELSE
        v_valor_fidelidade := NEW.total * (v_config.cashback_percentual / 100);
        v_pontos := 0;
    END IF;

    -- Insert into statement
    INSERT INTO public.extrato_fidelidade (cliente_id, venda_id, tipo, valor, pontos, data_expiracao, descricao)
    VALUES (NEW.cliente_id, NEW.id, 'credito', v_valor_fidelidade, v_pontos, v_expiracao, 'Compra realizada');

    -- Update client totals
    UPDATE public.clientes 
    SET saldo_fidelidade = saldo_fidelidade + v_valor_fidelidade,
        total_acumulado_vendas = total_acumulado_vendas + NEW.total
    WHERE id = NEW.cliente_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_processar_fidelidade_venda
AFTER INSERT ON public.vendas
FOR EACH ROW EXECUTE FUNCTION public.fn_processar_fidelidade_venda();

-- Realtime support
ALTER PUBLICATION supabase_realtime ADD TABLE public.extrato_fidelidade;
ALTER PUBLICATION supabase_realtime ADD TABLE public.configuracoes_fidelidade;
