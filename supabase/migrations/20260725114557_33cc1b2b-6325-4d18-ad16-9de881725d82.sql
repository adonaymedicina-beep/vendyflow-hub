CREATE OR REPLACE FUNCTION public.ajustar_estoque_conferencia(
  _variante_id uuid,
  _conferido integer,
  _motivo text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _tenant uuid;
  _loja uuid;
  _saldo integer;
  _delta integer;
  _novo integer;
BEGIN
  IF _conferido IS NULL OR _conferido < 0 THEN
    RAISE EXCEPTION 'conferido inválido';
  END IF;

  SELECT tenant_id, COALESCE(estoque, 0) INTO _tenant, _saldo
  FROM public.produto_variantes
  WHERE id = _variante_id
  FOR UPDATE;

  IF _tenant IS NULL THEN
    RAISE EXCEPTION 'variante não encontrada';
  END IF;

  IF _tenant <> public.my_tenant_id() THEN
    RAISE EXCEPTION 'acesso negado';
  END IF;

  SELECT id INTO _loja
  FROM public.lojas
  WHERE tenant_id = _tenant
  ORDER BY created_at ASC
  LIMIT 1;

  IF _loja IS NULL THEN
    RAISE EXCEPTION 'loja não encontrada para o tenant';
  END IF;

  _delta := _conferido - _saldo;
  _novo := GREATEST(0, _saldo + _delta);

  UPDATE public.produto_variantes
    SET estoque = _novo
    WHERE id = _variante_id;

  INSERT INTO public.movimentacoes_estoque
    (tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
  VALUES
    (_tenant, _loja, _variante_id, 'ajuste', _delta,
     COALESCE(_motivo, 'Conferência de estoque'));

  RETURN jsonb_build_object(
    'variante_id', _variante_id,
    'saldo_anterior', _saldo,
    'conferido', _conferido,
    'delta', _delta,
    'saldo_novo', _novo
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ajustar_estoque_conferencia(uuid, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ajustar_estoque_conferencia(uuid, integer, text) TO authenticated;