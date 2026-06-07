CREATE TYPE public.status_parcela AS ENUM ('pendente', 'enviado', 'pago', 'vencido');

CREATE TABLE public.crediario_parcelas (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    venda_id UUID REFERENCES public.vendas(id),
    cliente_id UUID REFERENCES public.clientes(id),
    numero_parcela INTEGER NOT NULL,
    valor DECIMAL(10,2) NOT NULL,
    data_vencimento DATE NOT NULL,
    data_pagamento TIMESTAMP WITH TIME ZONE,
    status public.status_parcela NOT NULL DEFAULT 'pendente',
    link_boleto TEXT,
    link_pix TEXT,
    token_whatsapp UUID DEFAULT gen_random_uuid(),
    lembrete_3d_enviado BOOLEAN DEFAULT false,
    lembrete_1d_enviado BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.crediario_parcelas TO authenticated;
GRANT ALL ON public.crediario_parcelas TO service_role;

ALTER TABLE public.crediario_parcelas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários autenticados podem gerenciar parcelas" ON public.crediario_parcelas
    FOR ALL USING (true) WITH CHECK (true);

CREATE TRIGGER update_crediario_parcelas_updated_at BEFORE UPDATE ON public.crediario_parcelas
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();