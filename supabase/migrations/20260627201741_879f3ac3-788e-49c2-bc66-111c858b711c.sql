-- Adiciona tenant_id em crediario_parcelas se não existir (necessário para RLS)
ALTER TABLE public.crediario_parcelas
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE;

-- Garante que RLS existe corretamente em crediario_parcelas
ALTER TABLE public.crediario_parcelas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuários autenticados podem gerenciar parcelas" ON public.crediario_parcelas;

CREATE POLICY "tenant_crediario_parcelas" ON public.crediario_parcelas
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- Atualiza finalizar_venda para inserir em crediario_parcelas (tabela usada pelo front)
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
        INSERT INTO public.crediario_parcelas(tenant_id,cliente_id,venda_id,valor,numero_parcela,data_vencimento,status)
        VALUES (_tenant_id,_cliente_id,_venda_id,
          (_pagamento.valor/_pagamento.parcelas),
          i,
          (now()+(i||' months')::interval)::date,
          'pendente');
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
$$;

-- Atualiza cancelar_venda_completo para cancelar em crediario_parcelas (tabela correta)
CREATE OR REPLACE FUNCTION public.cancelar_venda_completo(p_venda_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_venda  RECORD;
  v_item   RECORD;
  v_pag    RECORD;
BEGIN
  SELECT * INTO v_venda FROM public.vendas WHERE id = p_venda_id;
  IF v_venda IS NULL THEN RAISE EXCEPTION 'Venda não encontrada'; END IF;
  PERFORM public.assert_tenant_member(v_venda.tenant_id);
  IF v_venda.status = 'cancelada' THEN RETURN; END IF;

  FOR v_item IN SELECT * FROM public.itens_venda WHERE venda_id = p_venda_id LOOP
    UPDATE public.produto_variantes SET estoque = estoque + v_item.quantidade WHERE id = v_item.variante_id;
    INSERT INTO public.movimentacoes_estoque(tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
    VALUES (v_venda.tenant_id, v_venda.loja_id, v_item.variante_id, 'entrada', v_item.quantidade,
            'Estorno cancelamento Venda #' || p_venda_id::text);
  END LOOP;

  FOR v_pag IN SELECT * FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id AND forma_pagamento NOT IN ('credito_carteira', 'crediario') LOOP
    INSERT INTO public.caixa_movimentacoes(tenant_id, loja_id, sessao_id, tipo, valor, descricao)
    VALUES (v_venda.tenant_id, v_venda.loja_id, v_venda.sessao_id, 'estorno', v_pag.valor,
            'Estorno Venda #' || p_venda_id::text || ' (' || v_pag.forma_pagamento || ')');
  END LOOP;

  IF v_venda.cliente_id IS NOT NULL THEN
    UPDATE public.clientes
      SET total_compras = GREATEST(0, COALESCE(total_compras, 0) - v_venda.total),
          vendas_count  = GREATEST(0, COALESCE(vendas_count, 0) - 1),
          updated_at    = now()
      WHERE id = v_venda.cliente_id AND tenant_id = v_venda.tenant_id;
  END IF;

  UPDATE public.fidelidade_movimentos
    SET pontos = -pontos, descricao = 'Estorno pontos - Venda #' || p_venda_id::text
    WHERE venda_id = p_venda_id AND pontos > 0 AND tenant_id = v_venda.tenant_id;

  FOR v_pag IN SELECT * FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id AND forma_pagamento = 'credito_carteira' LOOP
    IF v_venda.cliente_id IS NOT NULL THEN
      UPDATE public.credito_cliente SET saldo = saldo + v_pag.valor
        WHERE cliente_id = v_venda.cliente_id AND tenant_id = v_venda.tenant_id;
      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, tipo, valor, motivo)
      VALUES (v_venda.tenant_id, v_venda.cliente_id, 'entrada', v_pag.valor,
              'Estorno crédito - Venda #' || p_venda_id::text);
    END IF;
  END LOOP;

  UPDATE public.lancamentos_financeiros SET status='cancelado', updated_at=now() WHERE venda_id=p_venda_id;
  UPDATE public.comissoes SET status='cancelada' WHERE venda_id=p_venda_id AND (paga IS NULL OR NOT paga);

  UPDATE public.crediario_parcelas SET status='cancelado' WHERE venda_id=p_venda_id AND status='pendente';

  UPDATE public.vendas SET status='cancelada', updated_at=now() WHERE id=p_venda_id;
END;
$$;