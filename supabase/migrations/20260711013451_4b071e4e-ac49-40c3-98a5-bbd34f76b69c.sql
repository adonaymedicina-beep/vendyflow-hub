
-- =====================================================================
-- finalizar_venda: normaliza credito_loja/saldo_troca com validação de saldo
-- =====================================================================
CREATE OR REPLACE FUNCTION public.finalizar_venda(_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _tenant_id uuid; _loja_id uuid; _vendedor_id uuid; _cliente_id uuid; _sessao_id uuid;
  _venda_id uuid; _total integer; _subtotal integer; _desconto integer;
  _item record; _pagamento record; _comissao_percent numeric; _comissao_valor integer;
  _pontos_ganhos integer; _credito_usado integer := 0;
  _forma text; _saldo_atual integer; _motivo text;
BEGIN
  _tenant_id := (_payload->>'tenant_id')::uuid;
  PERFORM public.assert_tenant_member(_tenant_id);
  _loja_id := (_payload->>'loja_id')::uuid;
  _vendedor_id := (_payload->>'vendedor_id')::uuid;
  _cliente_id := (_payload->>'cliente_id')::uuid;
  _sessao_id := (_payload->>'sessao_id')::uuid;
  _total := (_payload->>'total')::integer;
  _subtotal := (_payload->>'subtotal')::integer;
  _desconto := (_payload->>'desconto')::integer;

  IF NOT EXISTS (SELECT 1 FROM public.lojas WHERE id=_loja_id AND tenant_id=_tenant_id) THEN
    RAISE EXCEPTION 'Loja não pertence ao tenant';
  END IF;

  INSERT INTO public.vendas(tenant_id,loja_id,cliente_id,vendedor_id,sessao_id,subtotal,desconto,total,status)
  VALUES (_tenant_id,_loja_id,_cliente_id,_vendedor_id,_sessao_id,_subtotal,_desconto,_total,'finalizada')
  RETURNING id INTO _venda_id;

  FOR _item IN SELECT * FROM jsonb_to_recordset(_payload->'itens') AS x(
    produto_id uuid, variante_id uuid, quantidade integer, preco_unitario integer, subtotal integer, total integer) LOOP
    INSERT INTO public.itens_venda(tenant_id,venda_id,produto_id,variante_id,quantidade,preco_unitario,subtotal,total)
      VALUES (_tenant_id,_venda_id,_item.produto_id,_item.variante_id,_item.quantidade,_item.preco_unitario,_item.subtotal,_item.total);
    UPDATE public.produto_variantes SET estoque=estoque-_item.quantidade WHERE id=_item.variante_id AND tenant_id=_tenant_id;
    INSERT INTO public.movimentacoes_estoque(tenant_id,loja_id,variante_id,tipo,quantidade,motivo)
      VALUES (_tenant_id,_loja_id,_item.variante_id,'saida',_item.quantidade,'Venda #'||_venda_id);
  END LOOP;

  FOR _pagamento IN SELECT * FROM jsonb_to_recordset(_payload->'pagamentos') AS x(
    forma_pagamento text, valor integer, parcelas integer, taxa_valor integer) LOOP

    -- Normaliza alias legado para nome canônico
    _forma := _pagamento.forma_pagamento;
    IF _forma = 'credito_carteira' THEN _forma := 'credito_loja'; END IF;

    -- Persiste sempre o nome canônico
    INSERT INTO public.pagamentos_venda(tenant_id,venda_id,forma_pagamento,valor,parcelas,taxa_valor)
      VALUES (_tenant_id,_venda_id,_forma,_pagamento.valor,_pagamento.parcelas,COALESCE(_pagamento.taxa_valor,0));

    IF _forma IN ('credito_loja','saldo_troca') THEN
      IF _cliente_id IS NULL THEN
        RAISE EXCEPTION 'Pagamento com % exige cliente selecionado', _forma;
      END IF;

      -- Lock + leitura do saldo atual
      SELECT COALESCE(saldo,0) INTO _saldo_atual
        FROM public.credito_cliente
        WHERE tenant_id=_tenant_id AND cliente_id=_cliente_id
        FOR UPDATE;

      IF _saldo_atual IS NULL THEN _saldo_atual := 0; END IF;

      IF _pagamento.valor > _saldo_atual THEN
        RAISE EXCEPTION 'Saldo insuficiente para % — disponível: R$ %, solicitado: R$ %',
          _forma,
          to_char(_saldo_atual/100.0,'FM999G999G990D00'),
          to_char(_pagamento.valor/100.0,'FM999G999G990D00');
      END IF;

      _motivo := CASE WHEN _forma='saldo_troca'
                      THEN 'Saldo de troca - Venda #'||_venda_id
                      ELSE 'Crédito da loja - Venda #'||_venda_id END;

      -- O trigger fn_atualizar_saldo_credito atualiza credito_cliente.saldo
      INSERT INTO public.credito_movimentos(tenant_id,cliente_id,venda_id,valor,tipo,motivo)
        VALUES (_tenant_id,_cliente_id,_venda_id,_pagamento.valor,'saida',_motivo);

      _credito_usado := _credito_usado + _pagamento.valor;

    ELSIF _forma = 'crediario' AND _cliente_id IS NOT NULL THEN
      FOR i IN 1.._pagamento.parcelas LOOP
        INSERT INTO public.crediario_parcelas(tenant_id,cliente_id,venda_id,valor,numero_parcela,data_vencimento,status)
        VALUES (_tenant_id,_cliente_id,_venda_id,
          (_pagamento.valor/_pagamento.parcelas),
          i,
          (now()+(i||' months')::interval)::date,
          'pendente');
      END LOOP;
    END IF;

    -- Só entra no caixa dinheiro "novo": não credito da loja, saldo de troca ou crediário
    IF _forma NOT IN ('credito_loja','saldo_troca','crediario') THEN
      INSERT INTO public.caixa_movimentacoes(tenant_id,loja_id,sessao_id,tipo,valor,descricao)
        VALUES (_tenant_id,_loja_id,_sessao_id,'venda',_pagamento.valor,'Venda #'||_venda_id||' ('||_forma||')');
    END IF;
  END LOOP;

  SELECT COALESCE(comissao_percentual,5) INTO _comissao_percent FROM public.tenant_members WHERE user_id=_vendedor_id AND tenant_id=_tenant_id;
  _comissao_valor := (_total*(_comissao_percent/100.0))::integer;
  INSERT INTO public.comissoes(tenant_id,vendedor_id,venda_id,valor,status) VALUES (_tenant_id,_vendedor_id,_venda_id,_comissao_valor,'pendente');

  IF _cliente_id IS NOT NULL THEN
    _pontos_ganhos := (_total/1000);
    IF _pontos_ganhos>0 AND public.check_feature(_tenant_id,'fidelidade') THEN
      INSERT INTO public.fidelidade_movimentos(tenant_id,cliente_id,venda_id,pontos,descricao)
        VALUES (_tenant_id,_cliente_id,_venda_id,_pontos_ganhos,'Pontos ganhos na Venda #'||_venda_id);
    END IF;
    UPDATE public.clientes SET
      total_compras=COALESCE(total_compras,0)+_total,
      vendas_count=COALESCE(vendas_count,0)+1,
      ticket_medio=(COALESCE(total_compras,0)+_total)/(COALESCE(vendas_count,0)+1),
      ultima_compra=now(), updated_at=now()
    WHERE id=_cliente_id AND tenant_id=_tenant_id;
    INSERT INTO public.interacoes_cliente(tenant_id,cliente_id,vendedor_id,tipo,detalhes)
      VALUES (_tenant_id,_cliente_id,_vendedor_id,'venda','Venda finalizada no PDV. Cupom #'||_venda_id);
  END IF;

  INSERT INTO public.lancamentos_financeiros(tenant_id,tipo,valor,descricao,categoria,data_pagamento,venda_id)
    VALUES (_tenant_id,'receita',_total,'Venda #'||_venda_id,'Vendas PDV',now(),_venda_id);

  RETURN jsonb_build_object('ok',true,'venda_id',_venda_id);
END;
$function$;

-- =====================================================================
-- cancelar_venda_completo(uuid,uuid): estorno correto de credito_loja/saldo_troca
-- (apenas o bloco de reversão de crédito é reescrito; demais efeitos permanecem)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.cancelar_venda_completo(p_venda_id uuid, p_tenant_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_venda public.vendas%ROWTYPE;
  v_item record;
  v_pag record;
  v_sessao public.caixa_sessoes%ROWTYPE;
  v_pontos_estornados integer := 0;
  v_credito_pag_inteiro integer := 0;
  v_credito_pag_numeric numeric := 0;
  v_cupom_id uuid;
  v_total_ativo integer := 0;
  v_count_ativo integer := 0;
  v_ultima_compra timestamptz;
  v_nota_fiscal record;
  v_horas_desde_emissao numeric;
BEGIN
  IF p_venda_id IS NULL OR p_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Venda e tenant são obrigatórios';
  END IF;

  PERFORM public.assert_tenant_member(p_tenant_id);

  SELECT * INTO v_venda
  FROM public.vendas
  WHERE id = p_venda_id AND tenant_id = p_tenant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada para este tenant';
  END IF;

  IF v_venda.status = 'cancelada' THEN
    RETURN jsonb_build_object('ok', true, 'already_cancelled', true, 'venda_id', p_venda_id);
  END IF;

  -- Trava fiscal SEFAZ
  SELECT id, status, data_emissao
    INTO v_nota_fiscal
  FROM public.notas_fiscais
  WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_nota_fiscal.id IS NOT NULL AND v_nota_fiscal.status = 'autorizada' THEN
    v_horas_desde_emissao := EXTRACT(EPOCH FROM (now() - v_nota_fiscal.data_emissao)) / 3600.0;
    IF v_horas_desde_emissao >= 24 THEN
      RAISE EXCEPTION 'Venda com NFC-e autorizada há mais de 24h — use o fluxo de Trocas/Devolução';
    ELSE
      RAISE EXCEPTION 'Cancele a NFC-e na SEFAZ antes de cancelar a venda';
    END IF;
  END IF;

  -- Estoque: devolve
  FOR v_item IN
    SELECT variante_id, quantidade FROM public.itens_venda
    WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id
  LOOP
    UPDATE public.produto_variantes
      SET estoque = COALESCE(estoque,0) + v_item.quantidade
      WHERE id = v_item.variante_id AND tenant_id = p_tenant_id;
    INSERT INTO public.movimentacoes_estoque(tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
      VALUES (p_tenant_id, v_venda.loja_id, v_item.variante_id, 'entrada', v_item.quantidade,
              'Estorno cancelamento Venda #' || p_venda_id::text);
  END LOOP;

  -- Caixa: estorna apenas pagamentos que entraram no caixa
  SELECT * INTO v_sessao FROM public.caixa_sessoes WHERE id = v_venda.sessao_id;
  IF v_sessao.id IS NOT NULL AND v_sessao.status = 'aberto' THEN
    FOR v_pag IN
      SELECT forma_pagamento, valor FROM public.pagamentos_venda
      WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id
        AND forma_pagamento NOT IN ('credito_loja','credito_carteira','saldo_troca','crediario')
    LOOP
      INSERT INTO public.caixa_movimentacoes(tenant_id, loja_id, sessao_id, tipo, valor, descricao)
      VALUES (p_tenant_id, v_venda.loja_id, v_sessao.id, 'estorno', -v_pag.valor,
              'Estorno por cancelamento da Venda #' || p_venda_id::text || ' (' || COALESCE(v_pag.forma_pagamento,'pagamento') || ')');
    END LOOP;
  END IF;

  -- Estorno de crédito (credito_loja + legado credito_carteira + saldo_troca)
  -- O trigger fn_atualizar_saldo_credito recompõe o saldo automaticamente
  IF v_venda.cliente_id IS NOT NULL THEN
    SELECT COALESCE(SUM(valor),0)::integer INTO v_credito_pag_inteiro
    FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id
      AND forma_pagamento IN ('credito_loja','credito_carteira');

    IF v_credito_pag_inteiro > 0 THEN
      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, venda_id, tipo, valor, motivo)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, 'entrada', v_credito_pag_inteiro,
              'Estorno de crédito da loja por cancelamento da venda');
    END IF;

    SELECT COALESCE(SUM(valor),0)::integer INTO v_credito_pag_inteiro
    FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id
      AND forma_pagamento = 'saldo_troca';

    IF v_credito_pag_inteiro > 0 THEN
      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, venda_id, tipo, valor, motivo)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, 'entrada', v_credito_pag_inteiro,
              'Estorno de saldo de troca por cancelamento da venda');
    END IF;

    -- Estorno parcelas crediário pagas: devolve como crédito da loja
    SELECT COALESCE(SUM(valor),0)::integer INTO v_credito_pag_inteiro
    FROM public.crediario_parcelas
    WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id
      AND status = 'pago';

    IF v_credito_pag_inteiro > 0 THEN
      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, venda_id, tipo, valor, motivo)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, 'entrada', v_credito_pag_inteiro,
              'Crédito por parcela paga de venda cancelada');
    END IF;
  END IF;

  -- Cancela parcelas de crediário pendentes
  UPDATE public.crediario_parcelas
    SET status = 'cancelada', updated_at = now()
    WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND status = 'pendente';

  -- Cancela comissões pendentes
  UPDATE public.comissoes
    SET status = 'cancelada'
    WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND status = 'pendente';

  -- Reverte fidelidade
  SELECT COALESCE(SUM(pontos),0) INTO v_pontos_estornados
  FROM public.fidelidade_movimentos
  WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id;

  IF v_pontos_estornados > 0 AND v_venda.cliente_id IS NOT NULL THEN
    INSERT INTO public.fidelidade_movimentos(tenant_id, cliente_id, venda_id, pontos, descricao)
    VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, -v_pontos_estornados,
            'Estorno de pontos por cancelamento da venda');
  END IF;

  -- Estorno lançamento financeiro
  INSERT INTO public.lancamentos_financeiros(tenant_id, tipo, valor, descricao, categoria, data_pagamento, venda_id)
  VALUES (p_tenant_id, 'estorno', -v_venda.total,
          'Estorno cancelamento Venda #' || p_venda_id::text, 'Vendas PDV', now(), p_venda_id);

  -- Recalcula agregados do cliente
  IF v_venda.cliente_id IS NOT NULL THEN
    SELECT COALESCE(SUM(total),0)::integer, COUNT(*), MAX(created_at)
      INTO v_total_ativo, v_count_ativo, v_ultima_compra
      FROM public.vendas
      WHERE cliente_id = v_venda.cliente_id AND tenant_id = p_tenant_id
        AND id <> p_venda_id AND status <> 'cancelada';

    UPDATE public.clientes SET
      total_compras = v_total_ativo,
      vendas_count = v_count_ativo,
      ticket_medio = CASE WHEN v_count_ativo > 0 THEN v_total_ativo / v_count_ativo ELSE 0 END,
      ultima_compra = v_ultima_compra,
      updated_at = now()
    WHERE id = v_venda.cliente_id AND tenant_id = p_tenant_id;
  END IF;

  -- Marca venda cancelada
  UPDATE public.vendas SET status = 'cancelada', updated_at = now()
    WHERE id = p_venda_id AND tenant_id = p_tenant_id;

  INSERT INTO public.vendas_cancelamentos(tenant_id, venda_id, motivo, usuario_id)
  VALUES (p_tenant_id, p_venda_id, 'Cancelamento via sistema', auth.uid());

  RETURN jsonb_build_object('ok', true, 'venda_id', p_venda_id);
END;
$function$;
