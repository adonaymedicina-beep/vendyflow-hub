-- O custo unitário das vendas estava zerado; passa a ser preenchido pelo custo do produto.
CREATE OR REPLACE FUNCTION public.trg_itens_venda_custo() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(NEW.custo_unitario, 0) = 0 THEN
    SELECT coalesce(preco_custo, 0) INTO NEW.custo_unitario FROM public.produtos WHERE id = NEW.produto_id;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_itens_venda_custo ON public.itens_venda;
CREATE TRIGGER trg_itens_venda_custo BEFORE INSERT ON public.itens_venda FOR EACH ROW EXECUTE FUNCTION public.trg_itens_venda_custo();
REVOKE EXECUTE ON FUNCTION public.trg_itens_venda_custo() FROM PUBLIC, anon, authenticated;

UPDATE public.itens_venda i SET custo_unitario = p.preco_custo
FROM public.produtos p WHERE p.id = i.produto_id AND coalesce(i.custo_unitario, 0) = 0 AND coalesce(p.preco_custo, 0) > 0;
