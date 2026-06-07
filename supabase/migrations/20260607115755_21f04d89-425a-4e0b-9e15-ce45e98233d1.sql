CREATE OR REPLACE FUNCTION public.finalizar_venda(_payload jsonb)
RETURNS jsonb AS $$
DECLARE
  _tenant_id uuid;
  _loja_id uuid;
  _vendedor_id uuid;
  _cliente_id uuid;
  _sessao_id uuid;
  _venda_id uuid;
  _total integer;
  _item record;
  _pagamento record;
  _comissao_valor integer;
BEGIN
  -- 1. Extrair metadados
  _tenant_id := (_payload->>'tenant_id')::uuid;
  _loja_id := (_payload->>'loja_id')::uuid;
  _vendedor_id := (_payload->>'vendedor_id')::uuid;
  _cliente_id := (_payload->>'cliente_id')::uuid;
  _sessao_id := (_payload->>'sessao_id')::uuid;
  _total := (_payload->>'total')::integer;

  -- 2. Validar Feature
  IF NOT public.check_feature(_tenant_id, 'pdv') THEN
    RAISE EXCEPTION 'Feature PDV não habilitada para este plano.';
  END IF;

  -- 3. Inserir Venda
  INSERT INTO public.vendas (
    tenant_id, loja_id, cliente_id, vendedor_id, sessao_id, 
    subtotal, desconto, total, status
  ) VALUES (
    _tenant_id, _loja_id, _cliente_id, _vendedor_id, _sessao_id,
    (_payload->>'subtotal')::integer, (_payload->>'desconto')::integer, _total, 'finalizada'
  ) RETURNING id INTO _venda_id;

  -- 4. Inserir Itens e Atualizar Estoque
  FOR _item IN SELECT * FROM jsonb_to_recordset(_payload->'itens') AS x(
    produto_id uuid, variante_id uuid, quantidade integer, 
    preco_unitario integer, subtotal integer, total integer
  ) LOOP
    INSERT INTO public.itens_venda (
      tenant_id, venda_id, produto_id, variante_id, 
      quantidade, preco_unitario, subtotal, total
    ) VALUES (
      _tenant_id, _venda_id, _item.produto_id, _item.variante_id,
      _item.quantidade, _item.preco_unitario, _item.subtotal, _item.total
    );

    -- Baixar estoque
    UPDATE public.produto_variantes 
    SET estoque = estoque - _item.quantidade
    WHERE id = _item.variante_id AND tenant_id = _tenant_id;

    -- Movimentação
    INSERT INTO public.movimentacoes_estoque (
      tenant_id, loja_id, variante_id, tipo, quantidade, motivo
    ) VALUES (
      _tenant_id, _loja_id, _item.variante_id, 'saida', _item.quantidade, 'Venda #' || _venda_id
    );
  END LOOP;

  -- 5. Inserir Pagamentos
  FOR _pagamento IN SELECT * FROM jsonb_to_recordset(_payload->'pagamentos') AS x(
    forma_pagamento text, valor integer, parcelas integer
  ) LOOP
    INSERT INTO public.pagamentos_venda (
      tenant_id, venda_id, forma_pagamento, valor, parcelas
    ) VALUES (
      _tenant_id, _venda_id, _pagamento.forma_pagamento, _pagamento.valor, _pagamento.parcelas
    );

    -- Lançamento no Caixa
    INSERT INTO public.caixa_movimentacoes (
      tenant_id, loja_id, sessao_id, tipo, valor, descricao
    ) VALUES (
      _tenant_id, _loja_id, _sessao_id, 'venda', _pagamento.valor, 'Venda #' || _venda_id || ' (' || _pagamento.forma_pagamento || ')'
    );
  END LOOP;

  -- 6. Comissões (5% fixo para este exemplo)
  _comissao_valor := (_total * 0.05)::integer;
  INSERT INTO public.comissoes (
    tenant_id, vendedor_id, venda_id, valor, status
  ) VALUES (
    _tenant_id, _vendedor_id, _venda_id, _comissao_valor, 'pendente'
  );

  -- 7. Atualizar Cliente (se existir)
  IF _cliente_id IS NOT NULL THEN
    UPDATE public.clientes SET
      total_compras = total_compras + _total,
      ultima_compra = now(),
      updated_at = now()
    WHERE id = _cliente_id AND tenant_id = _tenant_id;

    -- Registrar Interação
    INSERT INTO public.interacoes_cliente (
      tenant_id, cliente_id, vendedor_id, tipo, detalhes
    ) VALUES (
      _tenant_id, _cliente_id, _vendedor_id, 'venda', 'Venda finalizada: R$ ' || (_total/100.0)
    );
  END IF;

  -- 8. Financeiro
  INSERT INTO public.lancamentos_financeiros (
    tenant_id, tipo, valor, descricao, categoria, data_pagamento
  ) VALUES (
    _tenant_id, 'receita', _total, 'Venda #' || _venda_id, 'Vendas PDV', now()
  );

  -- 9. Metas
  UPDATE public.metas_config 
  SET valor_realizado = valor_realizado + _total
  WHERE tenant_id = _tenant_id AND loja_id = _loja_id 
  AND mes = EXTRACT(MONTH FROM now()) AND ano = EXTRACT(YEAR FROM now());

  RETURN jsonb_build_object('ok', true, 'venda_id', _venda_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
