ALTER TABLE public.vendas_crediario
  DROP CONSTRAINT IF EXISTS vendas_crediario_status_check;

ALTER TABLE public.vendas_crediario
  ADD CONSTRAINT vendas_crediario_status_check
  CHECK (status IN ('pendente', 'pago', 'atrasado', 'renegociado', 'cancelado'));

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
  SELECT * INTO v_venda
  FROM public.vendas
  WHERE id = p_venda_id
  FOR UPDATE;

  IF v_venda IS NULL THEN
    RAISE EXCEPTION 'Venda não encontrada';
  END IF;

  PERFORM public.assert_tenant_member(v_venda.tenant_id);

  IF v_venda.status = 'cancelada' THEN
    RETURN;
  END IF;

  -- 1. Devolve estoque e registra movimentação de entrada quando houver variante vinculada.
  FOR v_item IN
    SELECT * FROM public.itens_venda WHERE venda_id = p_venda_id
  LOOP
    IF v_item.variante_id IS NOT NULL THEN
      UPDATE public.produto_variantes
        SET estoque = COALESCE(estoque, 0) + COALESCE(v_item.quantidade, 0)
        WHERE id = v_item.variante_id;

      INSERT INTO public.movimentacoes_estoque(tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
      VALUES (
        v_venda.tenant_id,
        v_venda.loja_id,
        v_item.variante_id,
        'entrada',
        COALESCE(v_item.quantidade, 0),
        'Estorno cancelamento Venda #' || p_venda_id::text
      );
    END IF;
  END LOOP;

  -- 2. Registra saída de caixa apenas para pagamentos que movimentaram caixa e vendas com sessão vinculada.
  IF v_venda.sessao_id IS NOT NULL THEN
    FOR v_pag IN
      SELECT * FROM public.pagamentos_venda
      WHERE venda_id = p_venda_id
        AND forma_pagamento NOT IN ('credito_carteira', 'crediario')
        AND COALESCE(valor, 0) > 0
    LOOP
      INSERT INTO public.caixa_movimentacoes(tenant_id, loja_id, sessao_id, tipo, valor, descricao)
      VALUES (
        v_venda.tenant_id,
        v_venda.loja_id,
        v_venda.sessao_id,
        'saida',
        COALESCE(v_pag.valor, 0),
        'Estorno Venda #' || p_venda_id::text || ' (' || COALESCE(v_pag.forma_pagamento, 'pagamento') || ')'
      );
    END LOOP;
  END IF;

  -- 3. Reverte indicadores do cliente.
  IF v_venda.cliente_id IS NOT NULL THEN
    UPDATE public.clientes
      SET total_compras = GREATEST(0, COALESCE(total_compras, 0) - COALESCE(v_venda.total, 0)),
          vendas_count  = GREATEST(0, COALESCE(vendas_count, 0) - 1),
          total_acumulado_vendas = GREATEST(0, COALESCE(total_acumulado_vendas, 0) - (COALESCE(v_venda.total, 0)::numeric / 100)),
          updated_at    = now()
      WHERE id = v_venda.cliente_id
        AND tenant_id = v_venda.tenant_id;
  END IF;

  -- 4. Estorna pontos de fidelidade.
  UPDATE public.fidelidade_movimentos
    SET pontos = -ABS(COALESCE(pontos, 0)),
        descricao = 'Estorno pontos - Venda #' || p_venda_id::text
    WHERE venda_id = p_venda_id
      AND pontos > 0
      AND tenant_id = v_venda.tenant_id;

  -- 5. Devolve crédito usado da carteira do cliente.
  FOR v_pag IN
    SELECT * FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id
      AND forma_pagamento = 'credito_carteira'
      AND COALESCE(valor, 0) > 0
  LOOP
    IF v_venda.cliente_id IS NOT NULL THEN
      UPDATE public.credito_cliente
        SET saldo = COALESCE(saldo, 0) + COALESCE(v_pag.valor, 0),
            updated_at = now()
        WHERE cliente_id = v_venda.cliente_id
          AND tenant_id = v_venda.tenant_id;

      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, venda_id, tipo, valor, motivo)
      VALUES (
        v_venda.tenant_id,
        v_venda.cliente_id,
        p_venda_id,
        'entrada',
        COALESCE(v_pag.valor, 0),
        'Estorno crédito - Venda #' || p_venda_id::text
      );
    END IF;
  END LOOP;

  -- 6. Cancela efeitos financeiros conectados à venda.
  UPDATE public.lancamentos_financeiros
    SET status = 'cancelado', updated_at = now()
    WHERE venda_id = p_venda_id
      AND tenant_id = v_venda.tenant_id;

  UPDATE public.comissoes
    SET status = CASE WHEN COALESCE(paga, false) THEN 'pago' ELSE 'cancelada' END
    WHERE venda_id = p_venda_id
      AND tenant_id = v_venda.tenant_id;

  UPDATE public.crediario_parcelas
    SET status = 'cancelado'
    WHERE venda_id = p_venda_id
      AND tenant_id = v_venda.tenant_id
      AND status IN ('pendente', 'enviado', 'vencido');

  UPDATE public.parcelas_crediario
    SET status = 'cancelado'
    WHERE venda_id = p_venda_id
      AND status <> 'pago';

  UPDATE public.vendas_crediario
    SET status = 'cancelado', updated_at = now()
    WHERE venda_id = p_venda_id
      AND tenant_id = v_venda.tenant_id
      AND status <> 'pago';

  -- 7. Marca pagamentos e a venda como cancelados.
  UPDATE public.pagamentos_venda
    SET status = 'cancelado'
    WHERE venda_id = p_venda_id
      AND tenant_id = v_venda.tenant_id;

  UPDATE public.vendas
    SET status = 'cancelada'
    WHERE id = p_venda_id
      AND tenant_id = v_venda.tenant_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.cancelar_venda_completo(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancelar_venda_completo(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.cancelar_venda_completo(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancelar_venda_completo(uuid) TO service_role;