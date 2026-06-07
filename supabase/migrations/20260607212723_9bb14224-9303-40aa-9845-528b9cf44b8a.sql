
-- Helper: garante que o usuário autenticado é membro do tenant informado
CREATE OR REPLACE FUNCTION public.assert_tenant_member(_tenant_id uuid)
RETURNS void
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Operação requer autenticação' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF _tenant_id IS NULL THEN
    RAISE EXCEPTION 'tenant_id obrigatório' USING ERRCODE = 'invalid_parameter_value';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.tenant_members
    WHERE user_id = auth.uid() AND tenant_id = _tenant_id
  ) AND NOT public.is_superadmin() THEN
    RAISE EXCEPTION 'Acesso negado ao tenant %', _tenant_id USING ERRCODE = 'insufficient_privilege';
  END IF;
END;
$$;

-- get_dre_consolidado
CREATE OR REPLACE FUNCTION public.get_dre_consolidado(_tenant_id uuid, _inicio date, _fim date)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _receita_bruta integer; _despesas_fixas integer; _custo_mercadoria integer;
  _impostos integer; _comissoes_total integer;
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);
  SELECT COALESCE(SUM(total), 0) INTO _receita_bruta FROM public.vendas
    WHERE tenant_id=_tenant_id AND status='finalizada' AND created_at::date BETWEEN _inicio AND _fim;
  SELECT COALESCE(SUM(valor), 0) INTO _despesas_fixas FROM public.lancamentos_financeiros
    WHERE tenant_id=_tenant_id AND tipo='despesa' AND categoria!='Estoque' AND data_vencimento BETWEEN _inicio AND _fim;
  SELECT COALESCE(SUM(valor), 0) INTO _custo_mercadoria FROM public.lancamentos_financeiros
    WHERE tenant_id=_tenant_id AND tipo='despesa' AND categoria='Estoque' AND data_vencimento BETWEEN _inicio AND _fim;
  SELECT COALESCE(SUM(valor), 0) INTO _comissoes_total FROM public.comissoes
    WHERE tenant_id=_tenant_id AND created_at::date BETWEEN _inicio AND _fim;
  _impostos := (_receita_bruta * 0.06)::integer;
  RETURN jsonb_build_object('receita_bruta',_receita_bruta,'despesas_fixas',_despesas_fixas,
    'custo_mercadoria',_custo_mercadoria,'impostos',_impostos,'comissoes',_comissoes_total,
    'lucro_liquido',_receita_bruta-_despesas_fixas-_custo_mercadoria-_impostos-_comissoes_total);
END;
$$;

-- resgatar_beneficio
CREATE OR REPLACE FUNCTION public.resgatar_beneficio(_tenant_id uuid, _cliente_id uuid, _tipo text, _valor integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _saldo_atual integer;
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);
  IF NOT EXISTS (SELECT 1 FROM public.clientes WHERE id=_cliente_id AND tenant_id=_tenant_id) THEN
    RAISE EXCEPTION 'Cliente não pertence ao tenant';
  END IF;
  IF _tipo = 'credito' THEN
    SELECT saldo INTO _saldo_atual FROM public.credito_cliente WHERE tenant_id=_tenant_id AND cliente_id=_cliente_id;
    IF COALESCE(_saldo_atual,0) < _valor THEN RETURN jsonb_build_object('ok',false,'error','Saldo de crédito insuficiente'); END IF;
    INSERT INTO public.credito_movimentos(tenant_id,cliente_id,tipo,valor,motivo)
      VALUES (_tenant_id,_cliente_id,'saida',_valor,'Resgate no PDV');
  ELSIF _tipo = 'fidelidade' THEN
    PERFORM public.fn_require_feature(_tenant_id,'fidelidade');
    INSERT INTO public.fidelidade_movimentos(tenant_id,cliente_id,pontos,descricao)
      VALUES (_tenant_id,_cliente_id,-(_valor*100),'Resgate de pontos no PDV');
  END IF;
  RETURN jsonb_build_object('ok',true);
END;
$$;

-- disparar_campanha
CREATE OR REPLACE FUNCTION public.disparar_campanha(_tenant_id uuid, _segmento text, _mensagem text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _count integer := 0;
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);
  PERFORM public.fn_require_feature(_tenant_id,'campanhas');
  INSERT INTO public.fila_mensagens(tenant_id,cliente_id,telefone,mensagem)
  SELECT _tenant_id, id, whatsapp, REPLACE(_mensagem,'{nome}',nome)
  FROM public.clientes
  WHERE tenant_id=_tenant_id AND ativo=true AND (
    (_segmento='todos') OR
    (_segmento='vip' AND score >= 80) OR
    (_segmento='inativos' AND ultima_compra < (now() - interval '60 days'))
  );
  GET DIAGNOSTICS _count = ROW_COUNT;
  RETURN jsonb_build_object('ok',true,'mensagens_agendadas',_count);
END;
$$;

-- transferir_estoque
CREATE OR REPLACE FUNCTION public.transferir_estoque(_tenant_id uuid, _variante_id uuid, _origem_loja_id uuid, _destino_loja_id uuid, _quantidade integer, _usuario_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);
  PERFORM public.fn_require_feature(_tenant_id,'multi_loja');
  IF NOT EXISTS (SELECT 1 FROM public.lojas WHERE id=_origem_loja_id AND tenant_id=_tenant_id) OR
     NOT EXISTS (SELECT 1 FROM public.lojas WHERE id=_destino_loja_id AND tenant_id=_tenant_id) THEN
    RAISE EXCEPTION 'Loja origem/destino não pertence ao tenant';
  END IF;
  INSERT INTO public.movimentacoes_estoque(tenant_id,loja_id,variante_id,tipo,quantidade,motivo)
    VALUES (_tenant_id,_origem_loja_id,_variante_id,'saida',_quantidade,'Transferência para Loja '||_destino_loja_id);
  INSERT INTO public.movimentacoes_estoque(tenant_id,loja_id,variante_id,tipo,quantidade,motivo)
    VALUES (_tenant_id,_destino_loja_id,_variante_id,'entrada',_quantidade,'Recebido da Loja '||_origem_loja_id);
  INSERT INTO public.audit_logs(tenant_id,actor_user_id,action,resource,details)
    VALUES (_tenant_id,auth.uid(),'transferencia_estoque','produtos',
      jsonb_build_object('variante_id',_variante_id,'origem',_origem_loja_id,'destino',_destino_loja_id,'qtd',_quantidade));
  RETURN jsonb_build_object('ok',true);
END;
$$;

-- get_vendas_consolidadas
CREATE OR REPLACE FUNCTION public.get_vendas_consolidadas(_tenant_id uuid, _inicio date, _fim date)
RETURNS TABLE(loja_nome text, total_vendas bigint, faturamento_total numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);
  IF NOT public.check_feature(_tenant_id,'multi_loja') THEN
    RETURN QUERY SELECT l.nome, COUNT(v.id)::bigint, SUM(v.total)::numeric
      FROM public.lojas l LEFT JOIN public.vendas v ON v.loja_id=l.id
      WHERE l.tenant_id=_tenant_id AND l.is_principal=true AND v.status='finalizada'
        AND v.created_at::date BETWEEN _inicio AND _fim GROUP BY l.nome;
  ELSE
    RETURN QUERY SELECT l.nome, COUNT(v.id)::bigint, SUM(v.total)::numeric
      FROM public.lojas l LEFT JOIN public.vendas v ON v.loja_id=l.id
      WHERE l.tenant_id=_tenant_id AND v.status='finalizada'
        AND v.created_at::date BETWEEN _inicio AND _fim GROUP BY l.nome;
  END IF;
END;
$$;

-- cancelar_assinatura
CREATE OR REPLACE FUNCTION public.cancelar_assinatura(_tenant_id uuid, _user_id uuid, _motivo text, _detalhes text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);
  -- Apenas owner pode cancelar
  IF NOT EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id=auth.uid() AND tenant_id=_tenant_id AND role='owner') THEN
    RAISE EXCEPTION 'Apenas o owner pode cancelar a assinatura' USING ERRCODE='insufficient_privilege';
  END IF;
  INSERT INTO public.trial_feedback(tenant_id,user_id,objection,details) VALUES(_tenant_id,auth.uid(),_motivo,_detalhes);
  UPDATE public.tenants SET status='canceling', updated_at=now() WHERE id=_tenant_id;
  INSERT INTO public.audit_logs(tenant_id,actor_user_id,action,resource,details)
    VALUES(_tenant_id,auth.uid(),'solicitacao_cancelamento','assinatura',jsonb_build_object('motivo',_motivo));
  RETURN jsonb_build_object('ok',true);
END;
$$;

-- cancelar_venda_completo: derivar tenant da venda e validar
CREATE OR REPLACE FUNCTION public.cancelar_venda_completo(p_venda_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_venda RECORD; v_item RECORD;
BEGIN
  SELECT * INTO v_venda FROM public.vendas WHERE id=p_venda_id;
  IF v_venda IS NULL THEN RAISE EXCEPTION 'Venda não encontrada'; END IF;
  PERFORM public.assert_tenant_member(v_venda.tenant_id);
  IF v_venda.status='cancelada' THEN RETURN; END IF;

  FOR v_item IN SELECT * FROM public.itens_venda WHERE venda_id=p_venda_id LOOP
    UPDATE public.produto_variantes SET estoque=estoque+v_item.quantidade WHERE id=v_item.variante_id;
  END LOOP;
  UPDATE public.lancamentos_financeiros SET status='cancelado', updated_at=now() WHERE venda_id=p_venda_id;
  UPDATE public.comissoes SET status='cancelada' WHERE venda_id=p_venda_id AND (paga IS NULL OR NOT paga);
  UPDATE public.parcelas_crediario SET status='cancelado' WHERE venda_id=p_venda_id AND status='pendente';
  UPDATE public.vendas SET status='cancelada', updated_at=now() WHERE id=p_venda_id;
END;
$$;

-- calcular_rfv_cliente: validar via tenant do cliente
CREATE OR REPLACE FUNCTION public.calcular_rfv_cliente(p_cliente_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_tenant uuid; v_recencia int; v_frequencia int; v_valor_total bigint;
  v_score_r int; v_score_f int; v_score_v int; v_segmento text; v_ultima timestamptz;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.clientes WHERE id=p_cliente_id;
  IF v_tenant IS NULL THEN RAISE EXCEPTION 'Cliente não encontrado'; END IF;
  PERFORM public.assert_tenant_member(v_tenant);
  SELECT EXTRACT(DAY FROM (now()-MAX(created_at)))::int, COUNT(id), SUM(total), MAX(created_at)
    INTO v_recencia, v_frequencia, v_valor_total, v_ultima
    FROM public.vendas WHERE cliente_id=p_cliente_id AND status='finalizada';
  v_recencia := COALESCE(v_recencia, 999);
  v_frequencia := COALESCE(v_frequencia, 0);
  v_valor_total := COALESCE(v_valor_total, 0);
  v_score_r := CASE WHEN v_recencia<30 THEN 5 WHEN v_recencia<60 THEN 4 WHEN v_recencia<90 THEN 3 WHEN v_recencia<120 THEN 2 ELSE 1 END;
  v_score_f := CASE WHEN v_frequencia>10 THEN 5 WHEN v_frequencia>5 THEN 4 WHEN v_frequencia>3 THEN 3 WHEN v_frequencia>1 THEN 2 ELSE 1 END;
  v_score_v := CASE WHEN v_valor_total>500000 THEN 5 WHEN v_valor_total>200000 THEN 4 WHEN v_valor_total>100000 THEN 3 WHEN v_valor_total>50000 THEN 2 ELSE 1 END;
  v_segmento := CASE
    WHEN v_score_r>=4 AND v_score_f>=4 AND v_score_v>=4 THEN 'VIP'
    WHEN v_score_r>=3 AND v_score_f>=3 THEN 'recorrente'
    WHEN v_score_r<=2 THEN 'em_risco'
    WHEN v_recencia>180 THEN 'inativo' ELSE 'novo' END;
  UPDATE public.clientes
    SET score_rfv=jsonb_build_object('r',v_score_r,'f',v_score_f,'v',v_score_v),
        segmento=v_segmento, total_compras=v_valor_total, vendas_count=v_frequencia,
        ultima_compra=v_ultima, updated_at=now()
    WHERE id=p_cliente_id;
END;
$$;

-- finalizar_venda: validar tenant do payload
CREATE OR REPLACE FUNCTION public.finalizar_venda(_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _tenant_id uuid; _loja_id uuid; _vendedor_id uuid; _cliente_id uuid; _sessao_id uuid;
  _venda_id uuid; _total integer; _subtotal integer; _desconto integer;
  _item record; _pagamento record; _comissao_percent numeric; _comissao_valor integer;
  _pontos_ganhos integer; _credito_usado integer := 0;
  _cliente_total_compras integer; _cliente_vendas_count integer;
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

  -- Validar que loja pertence ao tenant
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
    INSERT INTO public.pagamentos_venda(tenant_id,venda_id,forma_pagamento,valor,parcelas,taxa_valor)
      VALUES (_tenant_id,_venda_id,_pagamento.forma_pagamento,_pagamento.valor,_pagamento.parcelas,COALESCE(_pagamento.taxa_valor,0));
    IF _pagamento.forma_pagamento='credito_carteira' AND _cliente_id IS NOT NULL THEN
      _credito_usado := _credito_usado + _pagamento.valor;
      UPDATE public.credito_cliente SET saldo=saldo-_pagamento.valor WHERE cliente_id=_cliente_id AND tenant_id=_tenant_id;
      INSERT INTO public.credito_movimentos(tenant_id,cliente_id,valor,tipo,motivo)
        VALUES (_tenant_id,_cliente_id,_pagamento.valor,'saida','Pagamento Venda #'||_venda_id);
    ELSIF _pagamento.forma_pagamento='crediario' AND _cliente_id IS NOT NULL THEN
      FOR i IN 1.._pagamento.parcelas LOOP
        INSERT INTO public.boletos_crediario(tenant_id,cliente_id,venda_id,valor,parcela_numero,total_parcelas,data_vencimento,status)
        VALUES (_tenant_id,_cliente_id,_venda_id,(_pagamento.valor/_pagamento.parcelas),i,_pagamento.parcelas,(now()+(i||' months')::interval),'pendente');
      END LOOP;
    END IF;
    IF _pagamento.forma_pagamento NOT IN ('credito_carteira','crediario') THEN
      INSERT INTO public.caixa_movimentacoes(tenant_id,loja_id,sessao_id,tipo,valor,descricao)
        VALUES (_tenant_id,_loja_id,_sessao_id,'venda',_pagamento.valor,'Venda #'||_venda_id||' ('||_pagamento.forma_pagamento||')');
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
    SELECT total_compras, vendas_count INTO _cliente_total_compras,_cliente_vendas_count FROM public.clientes WHERE id=_cliente_id;
    UPDATE public.clientes SET
      total_compras=COALESCE(total_compras,0)+_total,
      vendas_count=COALESCE(vendas_count,0)+1,
      ticket_medio=(COALESCE(total_compras,0)+_total)/(COALESCE(vendas_count,0)+1),
      ultima_compra=now(), updated_at=now()
    WHERE id=_cliente_id AND tenant_id=_tenant_id;
    INSERT INTO public.interacoes_cliente(tenant_id,cliente_id,vendedor_id,tipo,detalhes)
      VALUES (_tenant_id,_cliente_id,_vendedor_id,'venda','Venda finalizada no PDV. Cupom #'||_venda_id);
  END IF;

  INSERT INTO public.lancamentos_financeiros(tenant_id,tipo,valor,descricao,categoria,data_pagamento)
    VALUES (_tenant_id,'receita',_total,'Venda #'||_venda_id,'Vendas PDV',now());

  RETURN jsonb_build_object('ok',true,'venda_id',_venda_id);
END;
$$;
