-- Ajustando a tabela existente nps_respostas
ALTER TABLE public.nps_respostas 
ADD COLUMN IF NOT EXISTS token UUID DEFAULT gen_random_uuid() UNIQUE,
ADD COLUMN IF NOT EXISTS respondido_em TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS sentimento TEXT,
ADD COLUMN IF NOT EXISTS categoria TEXT,
ADD COLUMN IF NOT EXISTS resumo_ia TEXT;

-- Renomeando nota para score se necessário (ou mantendo nota no código)
-- Vamos manter nota para evitar quebra de compatibilidade e ajustar o código TS

-- Configurações do NPS
CREATE TABLE IF NOT EXISTS public.configuracoes_nps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES auth.users(id),
    dias_pos_venda INTEGER DEFAULT 2,
    mensagem_template TEXT DEFAULT 'Olá {{nome}}, tudo bem? Gostaríamos de saber o que achou da sua última compra na {{loja}}. Como você nos avaliaria de 0 a 10?',
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Grants
GRANT ALL ON public.configuracoes_nps TO authenticated;
GRANT ALL ON public.configuracoes_nps TO service_role;
GRANT ALL ON public.nps_respostas TO authenticated;
GRANT ALL ON public.nps_respostas TO service_role;
GRANT SELECT, UPDATE ON public.nps_respostas TO anon;

-- RLS
ALTER TABLE public.configuracoes_nps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage config nps" ON public.configuracoes_nps FOR ALL TO authenticated USING (true);

-- Trigger para alertas de detratores
CREATE OR REPLACE FUNCTION public.check_nps_detrator()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.nota <= 6 AND (OLD.nota IS NULL OR OLD.nota > 6) THEN
        INSERT INTO public.alertas_cliente (cliente_id, tipo, mensagem, prioridade)
        VALUES (NEW.cliente_id, 'nps_detrator', 'Cliente avaliou com nota ' || NEW.nota || '. Verifique o comentário: ' || COALESCE(NEW.comentario, 'Sem comentário'), 'alta');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_nps_detrator ON public.nps_respostas;
CREATE TRIGGER trg_nps_detrator
AFTER UPDATE ON public.nps_respostas
FOR EACH ROW
WHEN (NEW.respondido_em IS NOT NULL)
EXECUTE FUNCTION public.check_nps_detrator();
