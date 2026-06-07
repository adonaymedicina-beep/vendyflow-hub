-- Tabela de Variantes (Cor x Tamanho)
CREATE TABLE IF NOT EXISTS public.variantes_produto (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    produto_id UUID NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
    cor TEXT,
    tamanho TEXT,
    sku TEXT UNIQUE,
    preco_venda DECIMAL(10,2),
    estoque_atual INTEGER DEFAULT 0,
    estoque_minimo INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.variantes_produto TO authenticated;
GRANT ALL ON public.variantes_produto TO service_role;
ALTER TABLE public.variantes_produto ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage variants" ON public.variantes_produto FOR ALL USING (true);

-- Tabela de Fotos do Produto
CREATE TABLE IF NOT EXISTS public.fotos_produto (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    produto_id UUID NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
    url_imagem TEXT NOT NULL,
    ordem INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.fotos_produto TO authenticated;
GRANT ALL ON public.fotos_produto TO service_role;
ALTER TABLE public.fotos_produto ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage product photos" ON public.fotos_produto FOR ALL USING (true);

-- Tabela de Movimentações de Estoque (Audit Trail / Multi-loja)
CREATE TABLE IF NOT EXISTS public.estoque_movimentacoes (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    variante_id UUID REFERENCES public.variantes_produto(id),
    loja_origem_id UUID REFERENCES public.lojas(id),
    loja_destino_id UUID REFERENCES public.lojas(id),
    quantidade INTEGER NOT NULL,
    tipo TEXT NOT NULL, -- 'ENTRADA', 'SAIDA', 'TRANSFERENCIA', 'AJUSTE', 'TROCA'
    motivo TEXT,
    usuario_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.estoque_movimentacoes TO authenticated;
GRANT ALL ON public.estoque_movimentacoes TO service_role;
ALTER TABLE public.estoque_movimentacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage stock movements" ON public.estoque_movimentacoes FOR ALL USING (true);

-- Tabela de Encomendas
CREATE TABLE IF NOT EXISTS public.encomendas (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    cliente_id UUID REFERENCES public.clientes(id),
    status TEXT DEFAULT 'pendente', -- 'pendente', 'separado', 'entregue', 'cancelado'
    total DECIMAL(10,2),
    data_entrega_prevista DATE,
    observacoes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.encomendas TO authenticated;
GRANT ALL ON public.encomendas TO service_role;
ALTER TABLE public.encomendas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage orders" ON public.encomendas FOR ALL USING (true);

-- Tabela de Itens da Encomenda
CREATE TABLE IF NOT EXISTS public.itens_encomenda (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    encomenda_id UUID REFERENCES public.encomendas(id) ON DELETE CASCADE,
    variante_id UUID REFERENCES public.variantes_produto(id),
    quantidade INTEGER NOT NULL,
    preco_unitario DECIMAL(10,2)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.itens_encomenda TO authenticated;
GRANT ALL ON public.itens_encomenda TO service_role;
ALTER TABLE public.itens_encomenda ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage order items" ON public.itens_encomenda FOR ALL USING (true);

-- Trigger para código de barras EAN13 automático (simplificado)
CREATE OR REPLACE FUNCTION public.generate_ean13() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.codigo_barras IS NULL THEN
    NEW.codigo_barras := '789' || LPAD(FLOOR(RANDOM() * 1000000000)::TEXT, 9, '0');
    -- Aqui poderia vir a lógica de dígito verificador real
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_ean13
BEFORE INSERT ON public.produtos
FOR EACH ROW EXECUTE FUNCTION public.generate_ean13();
