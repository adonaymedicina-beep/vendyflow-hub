-- Quantidade que entrou no lote (para "vendidas × sobraram" na tela de Lotes).
ALTER TABLE public.produto_lotes ADD COLUMN IF NOT EXISTS quantidade_inicial integer;
UPDATE public.produto_lotes SET quantidade_inicial = quantidade WHERE quantidade_inicial IS NULL;
CREATE OR REPLACE FUNCTION public.fn_lote_qtd_inicial() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.quantidade_inicial IS NULL THEN NEW.quantidade_inicial := NEW.quantidade; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_lote_qtd_inicial ON public.produto_lotes;
CREATE TRIGGER trg_lote_qtd_inicial BEFORE INSERT ON public.produto_lotes FOR EACH ROW EXECUTE FUNCTION public.fn_lote_qtd_inicial();
