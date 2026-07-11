
-- 1) Nova coluna
ALTER TABLE public.configuracoes_fidelidade
  ADD COLUMN IF NOT EXISTS estorno_automatico boolean NOT NULL DEFAULT true;

-- 2) finalizar_venda — usar configuração do tenant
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
  _fid_cfg record;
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

    _forma := _pagamento.forma_pagamento;
    IF _forma = 'credito_carteira' THEN _forma := 'credito_loja'; END IF;

    INSERT INTO public.pagamentos_venda(tenant_id,venda_id,forma_pagamento,valor,parcelas,taxa_valor)
      VALUES (_tenant_id,_venda_id,_forma,_pagamento.valor,_pagamento.parcelas,COALESCE(_pagamento.taxa_valor,0));

    IF _forma IN ('credito_loja','saldo_troca') THEN
      IF _cliente_id IS NULL THEN
        RAISE EXCEPTION 'Pagamento com % exige cliente selecionado', _forma;
      END IF;

      SELECT COALESCE(saldo,0) INTO _saldo_atual
        FROM public.credito_cliente
        WHERE tenant_id=_tenant_id AND cliente_id=_cliente_id
        FOR UPDATE;

      IF _saldo_atual IS NULL THEN _saldo_atual := 0; END IF;

      IF _pagamento.valor > _saldo_atual THEN
        RAISE EXCEPTION 'Saldo insuficiente do cliente (disponível: %, tentativa: %)', _saldo_atual, _pagamento.valor;
      END IF;

      _credito_usado := _credito_usado + _pagamento.valor;
      _motivo := CASE WHEN _forma='saldo_troca' THEN 'Uso de saldo de troca em Venda #'||_venda_id
                      ELSE 'Uso de crédito da loja em Venda #'||_venda_id END;
      INSERT INTO public.credito_movimentos(tenant_id,cliente_id,venda_id,valor,tipo,motivo)
        VALUES (_tenant_id,_cliente_id,_venda_id,_pagamento.valor,'saida',_motivo);

    ELSIF _forma IN ('dinheiro','pix','debito','credito','boleto') THEN
      INSERT INTO public.caixa_movimentacoes(tenant_id,sessao_id,tipo,valor,forma_pagamento,descricao)
        VALUES (_tenant_id,_sessao_id,'entrada',_pagamento.valor,_forma,'Venda #'||_venda_id);

    ELSIF _forma = 'crediario' AND _cliente_id IS NOT NULL THEN
      FOR i IN 1.._pagamento.parcelas LOOP
        INSERT INTO public.crediario_parcelas(tenant_id,cliente_id,venda_id,valor,numero_parcela,data_vencimento,status)
        VALUES (_tenant_id,_cliente_id,_venda_id,
                (_pagamento.valor/_pagamento.parcelas)::integer, i,
                (current_date + (i * 30))::date, 'pendente');
      END LOOP;
    END IF;
  END LOOP;

  -- Comissão
  SELECT percentual INTO _comissao_percent FROM public.funcionarios
    WHERE user_id=_vendedor_id AND tenant_id=_tenant_id;
  IF _comissao_percent IS NOT NULL AND _comissao_percent>0 THEN
    _comissao_valor := (_total * _comissao_percent / 100)::integer;
    INSERT INTO public.comissoes(tenant_id,vendedor_id,venda_id,valor,percentual,status)
      VALUES (_tenant_id,_vendedor_id,_venda_id,_comissao_valor,_comissao_percent,'pendente');
  END IF;

  -- Fidelidade — usa configuração do tenant (fallback: 1 pt por R$10)
  IF _cliente_id IS NOT NULL AND public.check_feature(_tenant_id,'fidelidade') THEN
    SELECT modo_fidelidade, pontos_por_real, cashback_percentual
      INTO _fid_cfg
      FROM public.configuracoes_fidelidade
      WHERE tenant_id = _tenant_id
      ORDER BY updated_at DESC NULLS LAST
      LIMIT 1;

    IF _fid_cfg.modo_fidelidade = 'cashback' THEN
      -- Cashback em centavos: total * percentual%
      _pontos_ganhos := FLOOR(_total * COALESCE(_fid_cfg.cashback_percentual, 0) / 100.0)::integer;
    ELSIF _fid_cfg.modo_fidelidade = 'pontos' THEN
      -- Pontos: (total em reais) * pontos_por_real
      _pontos_ganhos := FLOOR((_total / 100.0) * COALESCE(_fid_cfg.pontos_por_real, 0))::integer;
    ELSE
      -- Sem config: fallback histórico (1 ponto a cada R$10)
      _pontos_ganhos := (_total / 1000);
    END IF;

    IF _pontos_ganhos > 0 THEN
      INSERT INTO public.fidelidade_movimentos(tenant_id,cliente_id,venda_id,pontos,descricao)
        VALUES (_tenant_id,_cliente_id,_venda_id,_pontos_ganhos,
                CASE WHEN _fid_cfg.modo_fidelidade='cashback'
                     THEN 'Cashback (centavos) ganhos na Venda #'||_venda_id
                     ELSE 'Pontos ganhos na Venda #'||_venda_id END);
    END IF;
  END IF;

  IF _cliente_id IS NOT NULL THEN
    UPDATE public.clientes SET
      total_compras = COALESCE(total_compras,0) + _total,
      vendas_count = COALESCE(vendas_count,0) + 1,
      ultima_compra = now(),
      updated_at = now()
    WHERE id=_cliente_id AND tenant_id=_tenant_id;
    INSERT INTO public.interacoes_cliente(tenant_id,cliente_id,vendedor_id,tipo,detalhes)
      VALUES (_tenant_id,_cliente_id,_vendedor_id,'venda','Venda finalizada no PDV. Cupom #'||_venda_id);
  END IF;

  RETURN jsonb_build_object('venda_id', _venda_id, 'total', _total, 'credito_usado', _credito_usado);
END;
$function$;

-- 3) cancelar_venda_completo — respeita estorno_automatico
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
  v_estorno_auto boolean := true;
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

  -- Caixa: estorna pagamentos que entraram no caixa
  SELECT * INTO v_sessao FROM public.caixa_sessoes WHERE id = v_venda.sessao_id;
  IF v_sessao.id IS NOT NULL AND v_sessao.status = 'aberto' THEN
    FOR v_pag IN
      SELECT forma_pagamento, valor FROM public.pagamentos_venda
      WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id
        AND forma_pagamento IN ('dinheiro','pix','debito','credito','boleto')
    LOOP
      INSERT INTO public.caixa_movimentacoes(tenant_id, sessao_id, tipo, valor, forma_pagamento, descricao)
      VALUES (p_tenant_id, v_sessao.id, 'saida', v_pag.valor, v_pag.forma_pagamento,
              'Estorno cancelamento Venda #' || p_venda_id::text);
    END LOOP;
  END IF;

  -- Estorna crédito/saldo usado
  FOR v_pag IN
    SELECT forma_pagamento, valor FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id
      AND forma_pagamento IN ('credito_loja','credito_carteira','saldo_troca')
  LOOP
    IF v_venda.cliente_id IS NOT NULL THEN
      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, venda_id, valor, tipo, motivo)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, v_pag.valor, 'entrada',
              'Estorno cancelamento Venda #' || p_venda_id::text);
    END IF;
  END LOOP;

  -- Cancela parcelas de crediário pendentes
  UPDATE public.crediario_parcelas
    SET status = 'cancelada', updated_at = now()
    WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND status = 'pendente';

  -- Cancela comissões pendentes
  UPDATE public.comissoes
    SET status = 'cancelada'
    WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND status = 'pendente';

  -- Fidelidade: só estorna se a loja configurou estorno automático
  SELECT COALESCE(estorno_automatico, true) INTO v_estorno_auto
    FROM public.configuracoes_fidelidade
    WHERE tenant_id = p_tenant_id
    ORDER BY updated_at DESC NULLS LAST
    LIMIT 1;

  IF v_estorno_auto IS DISTINCT FROM false THEN
    SELECT COALESCE(SUM(pontos),0) INTO v_pontos_estornados
    FROM public.fidelidade_movimentos
    WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id;

    IF v_pontos_estornados > 0 AND v_venda.cliente_id IS NOT NULL THEN
      INSERT INTO public.fidelidade_movimentos(tenant_id, cliente_id, venda_id, pontos, descricao)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, -v_pontos_estornados,
              'Estorno de pontos por cancelamento da venda');
    END IF;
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

  UPDATE public.vendas SET status = 'cancelada', updated_at = now()
    WHERE id = p_venda_id AND tenant_id = p_tenant_id;

  INSERT INTO public.vendas_cancelamentos(tenant_id, venda_id, motivo, usuario_id)
  VALUES (p_tenant_id, p_venda_id, 'Cancelamento via sistema', auth.uid());

  RETURN jsonb_build_object('ok', true, 'venda_id', p_venda_id, 'fidelidade_estornada', v_estorno_auto);
END;
$function$;
