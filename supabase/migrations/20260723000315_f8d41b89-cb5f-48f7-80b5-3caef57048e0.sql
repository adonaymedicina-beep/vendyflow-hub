ALTER TABLE public.itens_venda
  ADD COLUMN IF NOT EXISTS custo_unitario integer;

CREATE OR REPLACE FUNCTION public.snapshot_custo_item_venda()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_custo integer;
BEGIN
  IF NEW.custo_unitario IS NOT NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.produto_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT preco_custo INTO v_custo
  FROM public.produtos
  WHERE id = NEW.produto_id;

  NEW.custo_unitario := COALESCE(v_custo, 0);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_snapshot_custo_item_venda ON public.itens_venda;
CREATE TRIGGER trg_snapshot_custo_item_venda
  BEFORE INSERT ON public.itens_venda
  FOR EACH ROW
  EXECUTE FUNCTION public.snapshot_custo_item_venda();