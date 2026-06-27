CREATE OR REPLACE FUNCTION public.atualizar_segmento_cliente(p_cliente_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_tenant      uuid;
  v_ultima      timestamptz;
  v_count       int;
  v_total       bigint;
  v_dias        int;
  v_segmento    text;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.clientes WHERE id = p_cliente_id;
  IF v_tenant IS NULL THEN RETURN; END IF;

  SELECT
    MAX(created_at),
    COUNT(*),
    COALESCE(SUM(total), 0)
  INTO v_ultima, v_count, v_total
  FROM public.vendas
  WHERE cliente_id = p_cliente_id
    AND status = 'finalizada';

  v_dias := CASE
    WHEN v_ultima IS NULL THEN 9999
    ELSE EXTRACT(DAY FROM (now() - v_ultima))::int
  END;

  v_segmento := CASE
    WHEN v_count = 0                          THEN 'novo'
    WHEN v_count = 1 AND v_dias <= 90         THEN 'primeira_compra'
    WHEN v_total >= 100000 AND v_dias <= 60   THEN 'VIP'
    WHEN v_count >= 3 AND v_dias <= 90        THEN 'recorrente'
    WHEN v_dias > 90 AND v_dias <= 180        THEN 'em_risco'
    WHEN v_dias > 180                         THEN 'inativo'
    ELSE                                           'recorrente'
  END;

  UPDATE public.clientes
    SET segmento   = v_segmento,
        updated_at = now()
    WHERE id = p_cliente_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.atualizar_segmento_cliente(uuid) TO authenticated;