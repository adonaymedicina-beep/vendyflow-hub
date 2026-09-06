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
  v_receita_reconhecida integer := 0;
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
        AND forma_pagamento IN (
          'dinheiro','pix','debito','credito','credito_vista','credito_parcelado'
        )
    LOOP
      INSERT INTO public.caixa_movimentacoes(
        tenant_id, loja_id, sessao_id, tipo, valor, descricao
      )
      VALUES (
        p_tenant_id,
        v_venda.loja_id,
        v_sessao.id,
        'estorno_cancelamento',
        v_pag.valor,
        'Estorno cancelamento Venda #' || p_venda_id::text
          || ' (' || v_pag.forma_pagamento || ')'
      );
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
  -- 'cancelado' (masculino) é o valor real do enum status_parcela. Estava
  -- gravando 'cancelada' e derrubando a transação inteira.
  UPDATE public.crediario_parcelas
    SET status = 'cancelado', updated_at = now()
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
  -- tipo='estorno' viola lancamentos_financeiros_tipo_check (só aceita
  -- 'receita'/'despesa'). Usamos 'receita' negativa porque é o tipo que as
  -- telas somam (DynamicKpiCard, VisaoGeralPanel, ContasReceberPanel,
  -- widgets da Lu). E estornamos só o que foi de fato reconhecido:
  -- finalizar_venda lança receita apenas da parte à vista, o crediário vira
  -- receita parcela a parcela em baixar_parcela_crediario.
  SELECT COALESCE(SUM(valor), 0) INTO v_receita_reconhecida
    FROM public.lancamentos_financeiros
   WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND tipo = 'receita';

  IF v_receita_reconhecida > 0 THEN
    INSERT INTO public.lancamentos_financeiros(tenant_id, tipo, valor, descricao, categoria, data_pagamento, venda_id)
    VALUES (p_tenant_id, 'receita', -v_receita_reconhecida,
            'Estorno cancelamento Venda #' || p_venda_id::text, 'Vendas PDV', now(), p_venda_id);
  END IF;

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

  -- public.vendas NÃO tem coluna updated_at (tem created_at e cancelada_em).
  -- Este era o último comando da função e falhava sempre, revertendo todo o
  -- cancelamento. cancelada_em é a coluna correta, usada até a migration
  -- 20260711013451 reescrever a função.
  UPDATE public.vendas
     SET status = 'cancelada',
         cancelada_em = COALESCE(cancelada_em, now())
    WHERE id = p_venda_id AND tenant_id = p_tenant_id;

  INSERT INTO public.vendas_cancelamentos(tenant_id, venda_id, motivo, usuario_id)
  VALUES (p_tenant_id, p_venda_id, 'Cancelamento via sistema', auth.uid());

  RETURN jsonb_build_object('ok', true, 'venda_id', p_venda_id, 'fidelidade_estornada', v_estorno_auto);
END;
$function$;

REVOKE ALL ON FUNCTION public.cancelar_venda_completo(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancelar_venda_completo(uuid, uuid) TO authenticated, service_role;