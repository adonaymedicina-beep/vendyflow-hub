
CREATE OR REPLACE FUNCTION public.converter_malinha_em_venda(
  p_malinha_id uuid,
  p_forma_pagamento text,
  p_parcelas integer DEFAULT 1
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _malinha record;
  _item record;
  _itens jsonb := '[]'::jsonb;
  _pagamentos jsonb;
  _subtotal integer := 0;
  _payload jsonb;
  _venda jsonb;
  _venda_id uuid;
  _count integer := 0;
  _estoque_atual integer;
BEGIN
  IF p_malinha_id IS NULL THEN
    RAISE EXCEPTION 'malinha_id obrigatório';
  END IF;
  IF p_forma_pagamento IS NULL OR btrim(p_forma_pagamento) = '' THEN
    RAISE EXCEPTION 'Forma de pagamento é obrigatória';
  END IF;

  -- Lock malinha e valida
  SELECT * INTO _malinha
    FROM public.malinhas
    WHERE id = p_malinha_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Malinha não encontrada';
  END IF;

  PERFORM public.assert_tenant_member(_malinha.tenant_id);

  IF _malinha.venda_id IS NOT NULL THEN
    RAISE EXCEPTION 'Malinha já foi convertida em venda';
  END IF;

  IF _malinha.status = 'Venda Gerada'::malinha_status THEN
    RAISE EXCEPTION 'Malinha já foi convertida em venda';
  END IF;

  IF _malinha.status NOT IN ('Aprovada'::malinha_status, 'Com Cliente'::malinha_status) THEN
    RAISE EXCEPTION 'Malinha não está pronta para conversão (status atual: %)', _malinha.status;
  END IF;

  IF _malinha.cliente_id IS NULL THEN
    RAISE EXCEPTION 'Malinha sem cliente associado';
  END IF;

  IF _malinha.vendedor_id IS NULL THEN
    RAISE EXCEPTION 'Malinha sem vendedor associado';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.lojas
    WHERE id = _malinha.loja_id AND tenant_id = _malinha.tenant_id
  ) THEN
    RAISE EXCEPTION 'Loja da malinha inválida';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.clientes
    WHERE id = _malinha.cliente_id AND tenant_id = _malinha.tenant_id
  ) THEN
    RAISE EXCEPTION 'Cliente da malinha inválido';
  END IF;

  -- Itens aprovados + lock variante para validar estoque
  FOR _item IN
    SELECT mi.produto_id, mi.variante_id, mi.quantidade, mi.preco_unitario_na_epoca
      FROM public.malinha_itens mi
      WHERE mi.malinha_id = _malinha.id
        AND mi.status = 'aprovado'
      ORDER BY mi.created_at
  LOOP
    SELECT estoque INTO _estoque_atual
      FROM public.produto_variantes
      WHERE id = _item.variante_id AND tenant_id = _malinha.tenant_id
      FOR UPDATE;

    IF _estoque_atual IS NULL THEN
      RAISE EXCEPTION 'Variante % não pertence ao tenant', _item.variante_id;
    END IF;
    IF _estoque_atual < _item.quantidade THEN
      RAISE EXCEPTION 'Estoque insuficiente para variante % (disponível %, necessário %)',
        _item.variante_id, _estoque_atual, _item.quantidade;
    END IF;

    _itens := _itens || jsonb_build_array(jsonb_build_object(
      'produto_id', _item.produto_id,
      'variante_id', _item.variante_id,
      'quantidade', _item.quantidade,
      'preco_unitario', _item.preco_unitario_na_epoca,
      'subtotal', _item.preco_unitario_na_epoca * _item.quantidade,
      'total', _item.preco_unitario_na_epoca * _item.quantidade
    ));
    _subtotal := _subtotal + (_item.preco_unitario_na_epoca * _item.quantidade);
    _count := _count + 1;
  END LOOP;

  IF _count = 0 THEN
    RAISE EXCEPTION 'Nenhum item aprovado para converter em venda';
  END IF;

  _pagamentos := jsonb_build_array(jsonb_build_object(
    'forma_pagamento', p_forma_pagamento,
    'valor', _subtotal,
    'parcelas', COALESCE(p_parcelas, 1),
    'taxa_valor', 0
  ));

  _payload := jsonb_build_object(
    'tenant_id', _malinha.tenant_id,
    'loja_id', _malinha.loja_id,
    'vendedor_id', _malinha.vendedor_id,
    'cliente_id', _malinha.cliente_id,
    'sessao_id', NULL,
    'subtotal', _subtotal,
    'desconto', 0,
    'total', _subtotal,
    'itens', _itens,
    'pagamentos', _pagamentos,
    'origem', 'malinha'
  );

  -- Delega toda a lógica transacional ao finalizar_venda
  _venda := public.finalizar_venda(_payload);
  _venda_id := (_venda->>'venda_id')::uuid;

  IF _venda_id IS NULL THEN
    RAISE EXCEPTION 'Falha ao gerar venda a partir da malinha';
  END IF;

  UPDATE public.malinhas
    SET venda_id = _venda_id,
        status = 'Venda Gerada'::malinha_status,
        updated_at = now()
    WHERE id = _malinha.id;

  -- Auditoria (bypassa RLS via SECURITY DEFINER)
  INSERT INTO public.audit_logs(tenant_id, actor_user_id, action, resource, resource_id, details)
  VALUES (
    _malinha.tenant_id,
    auth.uid(),
    'malinha_convertida_em_venda',
    'malinha',
    _malinha.id::text,
    jsonb_build_object(
      'venda_id', _venda_id,
      'origem', 'malinha',
      'itens', _count,
      'total', _subtotal,
      'forma_pagamento', p_forma_pagamento
    )
  );

  RETURN jsonb_build_object(
    'ok', true,
    'malinha_id', _malinha.id,
    'venda_id', _venda_id,
    'total', _subtotal,
    'itens', _count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.converter_malinha_em_venda(uuid, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.converter_malinha_em_venda(uuid, text, integer) TO authenticated;
