-- Create Enum for Malinha Status
DO $$ BEGIN
    CREATE TYPE malinha_status AS ENUM ('Preparando', 'Enviada', 'Com Cliente', 'Aprovada', 'Venda Gerada', 'Devolvida');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create Malinhas Table
CREATE TABLE IF NOT EXISTS public.malinhas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    loja_id UUID NOT NULL,
    cliente_id UUID NOT NULL REFERENCES public.clientes(id),
    vendedor_id UUID REFERENCES auth.users(id),
    status malinha_status NOT NULL DEFAULT 'Preparando',
    data_entrega TIMESTAMP WITH TIME ZONE,
    data_devolucao_prevista TIMESTAMP WITH TIME ZONE,
    data_devolucao_real TIMESTAMP WITH TIME ZONE,
    venda_id UUID REFERENCES public.vendas(id),
    observacoes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create Malinha Itens Table
CREATE TABLE IF NOT EXISTS public.malinha_itens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    malinha_id UUID NOT NULL REFERENCES public.malinhas(id) ON DELETE CASCADE,
    produto_id UUID NOT NULL,
    variante_id UUID NOT NULL,
    quantidade INTEGER NOT NULL DEFAULT 1,
    preco_unitario_na_epoca INTEGER NOT NULL, -- em centavos
    status TEXT NOT NULL DEFAULT 'pendente', -- 'pendente', 'aprovado', 'devolvido'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE public.malinhas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.malinha_itens ENABLE ROW LEVEL SECURITY;

-- Permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.malinhas TO authenticated;
GRANT ALL ON public.malinhas TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.malinha_itens TO authenticated;
GRANT ALL ON public.malinha_itens TO service_role;

-- Policies (Scoped by tenant_id)
CREATE POLICY "Users can manage malinhas of their tenant" ON public.malinhas
    FOR ALL USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));

CREATE POLICY "Users can manage malinha items of their tenant" ON public.malinha_itens
    FOR ALL USING (malinha_id IN (SELECT id FROM public.malinhas));

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_malinhas_updated_at 
BEFORE UPDATE ON public.malinhas 
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Add to Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.malinhas;
ALTER PUBLICATION supabase_realtime ADD TABLE public.malinha_itens;
