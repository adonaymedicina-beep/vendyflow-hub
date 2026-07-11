
-- =========================================================
-- criar_malinha(_payload jsonb)
-- Cria a malinha, seus itens e reserva estoque, tudo transacional.
-- Payload esperado:
-- {
--   "tenant_id": uuid,
--   "loja_id": uuid,
--   "cliente_id": uuid,
--   "vendedor_id": uuid,
--   "data_entrega": timestamptz (opcional),
--   "observacoes": text (opcional),
--   "itens": [
--     { "produto_id": uuid, "variante_id": uuid,
--       "quantidade": int, "preco_unitario": int (centavos) }
--   ]
-- }
-- =========================================================
CREATE OR REPLACE FUNCTION public.criar_malinha(_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _tenant_id uuid;
  _loja_id uuid;
  _cliente_id uuid;
  _vendedor_id uuid;
  _data_entrega timestamptz;
  _observacoes text;
  _malinha_id uuid;
  _item jsonb;
  _produto_id uuid;
  _variante_id uuid;
  _qtd integer;
  _preco integer;
  _estoque_atual integer;
  _var_tenant uuid;
  _var_produto uuid;
  _itens_count integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;

  _tenant_id    := (_payload->>'tenant_id')::uuid;
  _loja_id      := (_payload->>'loja_id')::uuid;
  _cliente_id   := (_payload->>'cliente_id')::uuid;
  _vendedor_id  := NULLIF(_payload->>'vendedor_id','')::uuid;
  _data_entrega := NULLIF(_payload->>'data_entrega','')::timestamptz;
  _observacoes  := NULLIF(_payload->>'observacoes','');

  IF _tenant_id IS NULL THEN RAISE EXCEPTION 'tenant_id é obrigatório'; END IF;
  PERFORM public.assert_tenant_member(_tenant_id);

  IF _loja_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.lojas WHERE id=_loja_id AND tenant_id=_tenant_id
  ) THEN RAISE EXCEPTION 'Loja inválida para este tenant'; END IF;

  IF _cliente_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.clientes WHERE id=_cliente_id AND tenant_id=_tenant_id
  ) THEN RAISE EXCEPTION 'Cliente inválido para este tenant'; END IF;

  IF _vendedor_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.tenant_members
    WHERE user_id=_vendedor_id AND tenant_id=_tenant_id AND COALESCE(ativo,true)=true
  ) THEN RAISE EXCEPTION 'Vendedor inválido para este tenant'; END IF;

  IF _payload->'itens' IS NULL OR jsonb_typeof(_payload->'itens') <> 'array'
     OR jsonb_array_length(_payload->'itens') = 0 THEN
    RAISE EXCEPTION 'Malinha precisa ter pelo menos um item';
  END IF;

  INSERT INTO public.malinhas(
    tenant_id, loja_id, cliente_id, vendedor_id,
    status, data_entrega, observacoes
  ) VALUES (
    _tenant_id, _loja_id, _cliente_id, _vendedor_id,
    'Preparando'::malinha_status, _data_entrega, _observacoes
  )
  RETURNING id INTO _malinha_id;

  FOR _item IN SELECT * FROM jsonb_array_elements(_payload->'itens')
  LOOP
    _produto_id  := (_item->>'produto_id')::uuid;
    _variante_id := (_item->>'variante_id')::uuid;
    _qtd         := COALESCE((_item->>'quantidade')::integer, 0);
    _preco       := COALESCE((_item->>'preco_unitario')::integer, 0);

    IF _variante_id IS NULL OR _produto_id IS NULL THEN
      RAISE EXCEPTION 'Item inválido: produto/variante ausente';
    END IF;
    IF _qtd <= 0 THEN
      RAISE EXCEPTION 'Quantidade inválida para variante %', _variante_id;
    END IF;
    IF _preco < 0 THEN
      RAISE EXCEPTION 'Preço inválido para variante %', _variante_id;
    END IF;

    -- Lock variante e valida tenant/produto
    SELECT tenant_id, produto_id, estoque
      INTO _var_tenant, _var_produto, _estoque_atual
      FROM public.produto_variantes
      WHERE id = _variante_id
      FOR UPDATE;

    IF NOT FOUND OR _var_tenant IS DISTINCT FROM _tenant_id THEN
      RAISE EXCEPTION 'Variante % não pertence ao tenant', _variante_id;
    END IF;
    IF _var_produto IS DISTINCT FROM _produto_id THEN
      RAISE EXCEPTION 'Variante % não pertence ao produto informado', _variante_id;
    END IF;
    IF _estoque_atual < _qtd THEN
      RAISE EXCEPTION 'Estoque insuficiente para variante % (disponível %, necessário %)',
        _variante_id, _estoque_atual, _qtd;
    END IF;

    -- Reserva o estoque (baixa real, será revertido se malinha for cancelada
    -- ou convertida em venda — a conversão devolve tudo antes de baixar de novo).
    UPDATE public.produto_variantes
       SET estoque = estoque - _qtd
     WHERE id = _variante_id AND tenant_id = _tenant_id;

    INSERT INTO public.malinha_itens(
      malinha_id, produto_id, variante_id,
      quantidade, preco_unitario_na_epoca, status
    ) VALUES (
      _malinha_id, _produto_id, _variante_id,
      _qtd, _preco, 'pendente'
    );

    INSERT INTO public.movimentacoes_estoque(
      tenant_id, loja_id, variante_id, tipo, quantidade, motivo
    ) VALUES (
      _tenant_id, _loja_id, _variante_id, 'saida', _qtd,
      'Reserva Malinha #' || _malinha_id
    );

    _itens_count := _itens_count + 1;
  END LOOP;

  -- Auditoria
  INSERT INTO public.audit_logs(
    tenant_id, actor_user_id, action, resource, resource_id, details
  ) VALUES (
    _tenant_id, auth.uid(), 'malinha_criada', 'malinha', _malinha_id::text,
    jsonb_build_object(
      'itens', _itens_count,
      'cliente_id', _cliente_id,
      'vendedor_id', _vendedor_id,
      'loja_id', _loja_id
    )
  );

  RETURN jsonb_build_object(
    'ok', true,
    'malinha_id', _malinha_id,
    'itens', _itens_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.criar_malinha(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.criar_malinha(jsonb) TO authenticated;


-- =========================================================
-- converter_malinha_em_venda: passa a devolver a reserva antes
-- de delegar para finalizar_venda, evitando dupla baixa de estoque.
-- =========================================================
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

  SELECT * INTO _malinha
    FROM public.malinhas
    WHERE id = p_malinha_id
    FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'Malinha não encontrada'; END IF;
  PERFORM public.assert_tenant_member(_malinha.tenant_id);

  IF _malinha.venda_id IS NOT NULL
     OR _malinha.status = 'Venda Gerada'::malinha_status THEN
    RAISE EXCEPTION 'Malinha já foi convertida em venda';
  END IF;

  IF _malinha.status NOT IN ('Aprovada'::malinha_status, 'Com Cliente'::malinha_status) THEN
    RAISE EXCEPTION 'Malinha não está pronta para conversão (status atual: %)', _malinha.status;
  END IF;

  IF _malinha.cliente_id IS NULL THEN RAISE EXCEPTION 'Malinha sem cliente associado'; END IF;
  IF _malinha.vendedor_id IS NULL THEN RAISE EXCEPTION 'Malinha sem vendedor associado'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.lojas
    WHERE id = _malinha.loja_id AND tenant_id = _malinha.tenant_id
  ) THEN RAISE EXCEPTION 'Loja da malinha inválida'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.clientes
    WHERE id = _malinha.cliente_id AND tenant_id = _malinha.tenant_id
  ) THEN RAISE EXCEPTION 'Cliente da malinha inválido'; END IF;

  -- Devolve ao estoque TODAS as reservas desta malinha (aprovados + demais).
  -- Em seguida, o finalizar_venda irá baixar novamente apenas os aprovados.
  -- Resultado: aprovados = -qty (venda); pendentes/devolvidos = 0 (voltaram ao estoque).
  FOR _item IN
    SELECT mi.produto_id, mi.variante_id, mi.quantidade,
           mi.preco_unitario_na_epoca, mi.status
      FROM public.malinha_itens mi
      WHERE mi.malinha_id = _malinha.id
      ORDER BY mi.created_at
  LOOP
    SELECT estoque INTO _estoque_atual
      FROM public.produto_variantes
      WHERE id = _item.variante_id AND tenant_id = _malinha.tenant_id
      FOR UPDATE;

    IF _estoque_atual IS NULL THEN
      RAISE EXCEPTION 'Variante % não pertence ao tenant', _item.variante_id;
    END IF;

    UPDATE public.produto_variantes
       SET estoque = estoque + _item.quantidade
     WHERE id = _item.variante_id AND tenant_id = _malinha.tenant_id;

    INSERT INTO public.movimentacoes_estoque(
      tenant_id, loja_id, variante_id, tipo, quantidade, motivo
    ) VALUES (
      _malinha.tenant_id, _malinha.loja_id, _item.variante_id,
      'entrada', _item.quantidade,
      'Devolução Reserva Malinha #' || _malinha.id
    );

    IF _item.status = 'aprovado' THEN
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
    END IF;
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

  INSERT INTO public.audit_logs(
    tenant_id, actor_user_id, action, resource, resource_id, details
  ) VALUES (
    _malinha.tenant_id, auth.uid(),
    'malinha_convertida_em_venda', 'malinha', _malinha.id::text,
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
