-- 1. Add missing columns
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS vendas_count integer DEFAULT 0;
ALTER TABLE public.financeiro_metas ADD COLUMN IF NOT EXISTS valor_realizado bigint DEFAULT 0;
ALTER TABLE public.pagamentos_venda ADD COLUMN IF NOT EXISTS taxa_valor integer DEFAULT 0;

-- 2. Update RPC function for full propagation
CREATE OR REPLACE FUNCTION public.finalizar_venda(_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  _tenant_id uuid;
  _loja_id uuid;
  _vendedor_id uuid;
  _cliente_id uuid;
  _sessao_id uuid;
  _venda_id uuid;
  _total integer;
  _subtotal integer;
  _desconto integer;
  _item record;
  _pagamento record;
  _comissao_percent numeric;
  _comissao_valor integer;
  _pontos_ganhos integer;
  _credito_usado integer := 0;
  _cliente_total_compras integer;
  _cliente_vendas_count integer;
BEGIN
  -- 1. Extract metadata
  _tenant_id := (_payload->>'tenant_id')::uuid;
  _loja_id := (_payload->>'loja_id')::uuid;
  _vendedor_id := (_payload->>'vendedor_id')::uuid;
  _cliente_id := (_payload->>'cliente_id')::uuid;
  _sessao_id := (_payload->>'sessao_id')::uuid;
  _total := (_payload->>'total')::integer;
  _subtotal := (_payload->>'subtotal')::integer;
  _desconto := (_payload->>'desconto')::integer;

  -- 2. Insert Main Sale
  INSERT INTO public.vendas (
    tenant_id, loja_id, cliente_id, vendedor_id, sessao_id, 
    subtotal, desconto, total, status
  ) VALUES (
    _tenant_id, _loja_id, _cliente_id, _vendedor_id, _sessao_id,
    _subtotal, _desconto, _total, 'finalizada'
  ) RETURNING id INTO _venda_id;

  -- 3. Items, Inventory and Movement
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

    -- Decrement stock
    UPDATE public.produto_variantes 
    SET estoque = estoque - _item.quantidade
    WHERE id = _item.variante_id AND tenant_id = _tenant_id;

    -- Inventory movement log
    INSERT INTO public.movimentacoes_estoque (
      tenant_id, loja_id, variante_id, tipo, quantidade, motivo
    ) VALUES (
      _tenant_id, _loja_id, _item.variante_id, 'saida', _item.quantidade, 'Venda #' || _venda_id
    );
  END LOOP;

  -- 4. Process Payments
  FOR _pagamento IN SELECT * FROM jsonb_to_recordset(_payload->'pagamentos') AS x(
    forma_pagamento text, valor integer, parcelas integer, taxa_valor integer
  ) LOOP
    INSERT INTO public.pagamentos_venda (
      tenant_id, venda_id, forma_pagamento, valor, parcelas, taxa_valor
    ) VALUES (
      _tenant_id, _venda_id, _pagamento.forma_pagamento, _pagamento.valor, _pagamento.parcelas, COALESCE(_pagamento.taxa_valor, 0)
    );

    -- Specific logic per payment method
    IF _pagamento.forma_pagamento = 'credito_carteira' AND _cliente_id IS NOT NULL THEN
      _credito_usado := _credito_usado + _pagamento.valor;
      
      UPDATE public.credito_cliente 
      SET saldo = saldo - _pagamento.valor
      WHERE cliente_id = _cliente_id AND tenant_id = _tenant_id;

      INSERT INTO public.credito_movimentos (
        tenant_id, cliente_id, valor, tipo, motivo
      ) VALUES (
        _tenant_id, _cliente_id, _pagamento.valor, 'saida', 'Pagamento Venda #' || _venda_id
      );
    
    ELSIF _pagamento.forma_pagamento = 'crediario' AND _cliente_id IS NOT NULL THEN
      -- Generate crediário installments
      FOR i IN 1.._pagamento.parcelas LOOP
        INSERT INTO public.boletos_crediario (
          tenant_id, cliente_id, venda_id, valor, parcela_numero, 
          total_parcelas, data_vencimento, status
        ) VALUES (
          _tenant_id, _cliente_id, _venda_id, (_pagamento.valor / _pagamento.parcelas), i, 
          _pagamento.parcelas, (now() + (i || ' months')::interval), 'pendente'
        );
      END LOOP;
    END IF;

    -- Cashier Movement (only for what enters the drawer now)
    IF _pagamento.forma_pagamento NOT IN ('credito_carteira', 'crediario') THEN
      INSERT INTO public.caixa_movimentacoes (
        tenant_id, loja_id, sessao_id, tipo, valor, descricao
      ) VALUES (
        _tenant_id, _loja_id, _sessao_id, 'venda', _pagamento.valor, 'Venda #' || _venda_id || ' (' || _pagamento.forma_pagamento || ')'
      );
    END IF;
  END LOOP;

  -- 5. Commissions (Lookup seller percentage or default 5%)
  SELECT COALESCE(comissao_percentual, 5) INTO _comissao_percent 
  FROM public.tenant_members 
  WHERE user_id = _vendedor_id AND tenant_id = _tenant_id;

  _comissao_valor := (_total * (_comissao_percent / 100.0))::integer;
  INSERT INTO public.comissoes (
    tenant_id, vendedor_id, venda_id, valor, status
  ) VALUES (
    _tenant_id, _vendedor_id, _venda_id, _comissao_valor, 'pendente'
  );

  -- 6. CRM, Loyalty and Client Update
  IF _cliente_id IS NOT NULL THEN
    -- Loyalty points: 1 point per R$ 10.00 (1000 cents)
    _pontos_ganhos := (_total / 1000);
    
    IF _pontos_ganhos > 0 THEN
      INSERT INTO public.fidelidade_movimentos (
        tenant_id, cliente_id, venda_id, pontos, descricao
      ) VALUES (
        _tenant_id, _cliente_id, _venda_id, _pontos_ganhos, 'Pontos ganhos na Venda #' || _venda_id
      );
    END IF;

    -- Update client stats
    SELECT total_compras, vendas_count INTO _cliente_total_compras, _cliente_vendas_count
    FROM public.clientes WHERE id = _cliente_id;

    UPDATE public.clientes SET
      total_compras = COALESCE(total_compras, 0) + _total,
      vendas_count = COALESCE(vendas_count, 0) + 1,
      ticket_medio = (COALESCE(total_compras, 0) + _total) / (COALESCE(vendas_count, 0) + 1),
      ultima_compra = now(),
      updated_at = now()
    WHERE id = _cliente_id AND tenant_id = _tenant_id;

    -- Client interaction
    INSERT INTO public.interacoes_cliente (
      tenant_id, cliente_id, vendedor_id, tipo, detalhes
    ) VALUES (
      _tenant_id, _cliente_id, _vendedor_id, 'venda', 'Venda finalizada no PDV. Cupom #' || _venda_id
    );
  END IF;

  -- 7. Consolidated Financial Entry
  INSERT INTO public.lancamentos_financeiros (
    tenant_id, tipo, valor, descricao, categoria, data_pagamento
  ) VALUES (
    _tenant_id, 'receita', _total, 'Venda #' || _venda_id, 'Vendas PDV', now()
  );

  -- 8. Update Store Goals
  UPDATE public.metas_config 
  SET valor_realizado = COALESCE(valor_realizado, 0) + _total
  WHERE tenant_id = _tenant_id AND loja_id = _loja_id 
  AND mes = EXTRACT(MONTH FROM now()) AND ano = EXTRACT(YEAR FROM now());

  -- 9. Update Seller Goals
  UPDATE public.financeiro_metas
  SET valor_realizado = COALESCE(valor_realizado, 0) + _total
  WHERE tenant_id = _tenant_id AND funcionario_id = _vendedor_id
  AND referencia_mes_ano = date_trunc('month', now())::date;

  RETURN jsonb_build_object('ok', true, 'venda_id', _venda_id);
END;
$function$;