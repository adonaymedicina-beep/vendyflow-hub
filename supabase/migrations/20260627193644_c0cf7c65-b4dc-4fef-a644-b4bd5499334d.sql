CREATE OR REPLACE FUNCTION public.cancelar_venda_completo(p_venda_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_venda  RECORD;
  v_item   RECORD;
  v_pag    RECORD;
BEGIN
  -- Busca e valida a venda
  SELECT * INTO v_venda FROM public.vendas WHERE id = p_venda_id;
  IF v_venda IS NULL THEN RAISE EXCEPTION 'Venda não encontrada'; END IF;
  PERFORM public.assert_tenant_member(v_venda.tenant_id);
  IF v_venda.status = 'cancelada' THEN RETURN; END IF;

  -- 1. Restaurar estoque + registrar auditoria em movimentacoes_estoque
  FOR v_item IN
    SELECT * FROM public.itens_venda WHERE venda_id = p_venda_id
  LOOP
    UPDATE public.produto_variantes
      SET estoque = estoque + v_item.quantidade
      WHERE id = v_item.variante_id;

    INSERT INTO public.movimentacoes_estoque
      (tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
    VALUES
      (v_venda.tenant_id, v_venda.loja_id, v_item.variante_id,
       'entrada', v_item.quantidade,
       'Estorno cancelamento Venda #' || p_venda_id::text);
  END LOOP;

  -- 2. Estornar caixa (apenas pagamentos que geraram movimentacao de caixa)
  FOR v_pag IN
    SELECT * FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id
      AND forma_pagamento NOT IN ('credito_carteira', 'crediario')
  LOOP
    INSERT INTO public.caixa_movimentacoes
      (tenant_id, loja_id, sessao_id, tipo, valor, descricao)
    VALUES
      (v_venda.tenant_id, v_venda.loja_id, v_venda.sessao_id,
       'estorno', v_pag.valor,
       'Estorno Venda #' || p_venda_id::text || ' (' || v_pag.forma_pagamento || ')');
  END LOOP;

  -- 3. Decrementar total_compras e vendas_count do cliente
  IF v_venda.cliente_id IS NOT NULL THEN
    UPDATE public.clientes
      SET total_compras = GREATEST(0, COALESCE(total_compras, 0) - v_venda.total),
          vendas_count  = GREATEST(0, COALESCE(vendas_count, 0) - 1),
          updated_at    = now()
      WHERE id = v_venda.cliente_id
        AND tenant_id = v_venda.tenant_id;
  END IF;

  -- 4. Estornar pontos de fidelidade ganhos nesta venda
  IF EXISTS (
    SELECT 1 FROM public.fidelidade_movimentos
    WHERE venda_id = p_venda_id AND pontos > 0 AND tenant_id = v_venda.tenant_id
  ) THEN
    UPDATE public.fidelidade_movimentos
      SET pontos    = -pontos,
          descricao = 'Estorno pontos - Venda #' || p_venda_id::text
      WHERE venda_id = p_venda_id
        AND pontos > 0
        AND tenant_id = v_venda.tenant_id;
  END IF;

  -- 5. Devolver crédito de carteira usado na venda
  FOR v_pag IN
    SELECT * FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id AND forma_pagamento = 'credito_carteira'
  LOOP
    IF v_venda.cliente_id IS NOT NULL THEN
      UPDATE public.credito_cliente
        SET saldo = saldo + v_pag.valor
        WHERE cliente_id = v_venda.cliente_id
          AND tenant_id = v_venda.tenant_id;

      INSERT INTO public.credito_movimentos
        (tenant_id, cliente_id, tipo, valor, motivo)
      VALUES
        (v_venda.tenant_id, v_venda.cliente_id,
         'entrada', v_pag.valor,
         'Estorno crédito - Venda #' || p_venda_id::text);
    END IF;
  END LOOP;

  -- 6. Cancelar lançamentos financeiros, comissões e parcelas crediário
  UPDATE public.lancamentos_financeiros
    SET status = 'cancelado', updated_at = now()
    WHERE venda_id = p_venda_id;

  UPDATE public.comissoes
    SET status = 'cancelada'
    WHERE venda_id = p_venda_id
      AND (paga IS NULL OR NOT paga);

  UPDATE public.parcelas_crediario
    SET status = 'cancelado'
    WHERE venda_id = p_venda_id
      AND status = 'pendente';

  -- 7. Marcar a venda como cancelada
  UPDATE public.vendas
    SET status = 'cancelada', updated_at = now()
    WHERE id = p_venda_id;

END;
$$;