CREATE OR REPLACE FUNCTION public.trigger_atualizar_segmento_cliente()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.cliente_id IS NOT NULL AND NEW.status IN ('finalizada', 'cancelada') THEN
    PERFORM public.atualizar_segmento_cliente(NEW.cliente_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_segmento_cliente_pos_venda ON public.vendas;

CREATE TRIGGER trg_segmento_cliente_pos_venda
  AFTER INSERT OR UPDATE OF status ON public.vendas
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_atualizar_segmento_cliente();