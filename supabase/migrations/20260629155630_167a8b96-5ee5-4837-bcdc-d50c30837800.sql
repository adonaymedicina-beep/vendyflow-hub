
CREATE OR REPLACE FUNCTION public.cancelar_venda_completo(p_venda_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    VALUES (v_venda.tenant_id, v_venda.loja_id, v_venda.sessao_id, 'saida', v_pag.valor,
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
$function$;
