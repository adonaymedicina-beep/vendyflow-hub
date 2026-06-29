-- Padroniza dados existentes antes de trocar a regra
UPDATE public.comissoes
SET status = 'pago'
WHERE status = 'paga';

-- Permite o status cancelada, necessário quando uma venda é cancelada/estornada
ALTER TABLE public.comissoes
  DROP CONSTRAINT IF EXISTS comissoes_status_check;

ALTER TABLE public.comissoes
  ADD CONSTRAINT comissoes_status_check
  CHECK (status IN ('pendente', 'pago', 'cancelada'));

-- Recria a rotina completa de cancelamento com status compatíveis com as tabelas atuais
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

  IF v_venda IS NULL THEN
    RAISE EXCEPTION 'Venda não encontrada';
  END IF;

  PERFORM public.assert_tenant_member(v_venda.tenant_id);

  IF v_venda.status = 'cancelada' THEN
    RETURN;
  END IF;

  -- 1. Devolve estoque e registra movimentação de entrada
  FOR v_item IN SELECT * FROM public.itens_venda WHERE venda_id = p_venda_id LOOP
    UPDATE public.produto_variantes
      SET estoque = estoque + COALESCE(v_item.quantidade, 0)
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
  END LOOP;

  -- 2. Registra saída de caixa para pagamentos que movimentaram caixa
  FOR v_pag IN
    SELECT * FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id
      AND forma_pagamento NOT IN ('credito_carteira', 'crediario')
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

  -- 3. Reverte indicadores do cliente
  IF v_venda.cliente_id IS NOT NULL THEN
    UPDATE public.clientes
      SET total_compras = GREATEST(0, COALESCE(total_compras, 0) - COALESCE(v_venda.total, 0)),
          vendas_count  = GREATEST(0, COALESCE(vendas_count, 0) - 1),
          updated_at    = now()
      WHERE id = v_venda.cliente_id
        AND tenant_id = v_venda.tenant_id;
  END IF;

  -- 4. Estorna pontos de fidelidade
  UPDATE public.fidelidade_movimentos
    SET pontos = -ABS(COALESCE(pontos, 0)),
        descricao = 'Estorno pontos - Venda #' || p_venda_id::text
    WHERE venda_id = p_venda_id
      AND pontos > 0
      AND tenant_id = v_venda.tenant_id;

  -- 5. Devolve crédito usado da carteira do cliente
  FOR v_pag IN
    SELECT * FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id
      AND forma_pagamento = 'credito_carteira'
  LOOP
    IF v_venda.cliente_id IS NOT NULL THEN
      UPDATE public.credito_cliente
        SET saldo = COALESCE(saldo, 0) + COALESCE(v_pag.valor, 0)
        WHERE cliente_id = v_venda.cliente_id
          AND tenant_id = v_venda.tenant_id;

      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, tipo, valor, motivo)
      VALUES (
        v_venda.tenant_id,
        v_venda.cliente_id,
        'entrada',
        COALESCE(v_pag.valor, 0),
        'Estorno crédito - Venda #' || p_venda_id::text
      );
    END IF;
  END LOOP;

  -- 6. Cancela efeitos financeiros conectados à venda
  UPDATE public.lancamentos_financeiros
    SET status = 'cancelado', updated_at = now()
    WHERE venda_id = p_venda_id;

  UPDATE public.comissoes
    SET status = CASE WHEN COALESCE(paga, false) THEN 'pago' ELSE 'cancelada' END
    WHERE venda_id = p_venda_id;

  UPDATE public.crediario_parcelas
    SET status = 'cancelado'
    WHERE venda_id = p_venda_id
      AND status = 'pendente';

  -- 7. Marca a venda como cancelada
  UPDATE public.vendas
    SET status = 'cancelada', updated_at = now()
    WHERE id = p_venda_id;
END;
$function$;