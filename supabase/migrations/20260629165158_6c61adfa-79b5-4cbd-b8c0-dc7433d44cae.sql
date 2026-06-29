ALTER TABLE public.vendas
  ADD COLUMN IF NOT EXISTS cancelada_em timestamptz,
  ADD COLUMN IF NOT EXISTS cupom_id uuid REFERENCES public.cupons(id) ON DELETE SET NULL;

ALTER TABLE public.auditoria_estoque
  DROP CONSTRAINT IF EXISTS auditoria_estoque_tipo_check;
ALTER TABLE public.auditoria_estoque
  ADD CONSTRAINT auditoria_estoque_tipo_check
  CHECK (tipo = ANY (ARRAY['entrada'::text, 'saida'::text, 'transferencia'::text, 'ajuste'::text, 'retorno_cancelamento'::text]));

ALTER TABLE public.caixa_movimentacoes
  DROP CONSTRAINT IF EXISTS caixa_movimentacoes_tipo_check;
ALTER TABLE public.caixa_movimentacoes
  ADD CONSTRAINT caixa_movimentacoes_tipo_check
  CHECK (tipo = ANY (ARRAY['entrada'::text, 'saida'::text, 'sangria'::text, 'suprimento'::text, 'venda'::text, 'estorno_cancelamento'::text]));

ALTER TABLE public.extrato_fidelidade
  DROP CONSTRAINT IF EXISTS extrato_fidelidade_tipo_check;
ALTER TABLE public.extrato_fidelidade
  ADD CONSTRAINT extrato_fidelidade_tipo_check
  CHECK (tipo = ANY (ARRAY['credito'::text, 'debito'::text, 'estorno'::text, 'expirado'::text, 'estorno_cancelamento'::text]));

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
BEGIN
  IF p_venda_id IS NULL OR p_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Venda e tenant são obrigatórios';
  END IF;

  PERFORM public.assert_tenant_member(p_tenant_id);

  SELECT * INTO v_venda
  FROM public.vendas
  WHERE id = p_venda_id
    AND tenant_id = p_tenant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada para este tenant';
  END IF;

  IF v_venda.status = 'cancelada' THEN
    RETURN jsonb_build_object('ok', true, 'already_cancelled', true, 'venda_id', p_venda_id);
  END IF;

  -- A) Marca a venda como cancelada. O registro é preservado.
  UPDATE public.vendas
  SET status = 'cancelada',
      cancelada_em = COALESCE(cancelada_em, now())
  WHERE id = p_venda_id
    AND tenant_id = p_tenant_id;

  INSERT INTO public.vendas_cancelamentos(tenant_id, venda_id, motivo, usuario_id, data_cancelamento)
  VALUES (p_tenant_id, p_venda_id, 'Cancelamento de venda', auth.uid(), now());

  -- B) Estoque: devolve as quantidades e registra auditoria sem apagar histórico.
  FOR v_item IN
    SELECT iv.*, pv.estoque AS estoque_anterior
    FROM public.itens_venda iv
    LEFT JOIN public.produto_variantes pv
      ON pv.id = iv.variante_id
     AND pv.tenant_id = p_tenant_id
    WHERE iv.venda_id = p_venda_id
      AND iv.tenant_id = p_tenant_id
  LOOP
    IF v_item.variante_id IS NOT NULL THEN
      UPDATE public.produto_variantes
      SET estoque = COALESCE(estoque, 0) + COALESCE(v_item.quantidade, 0)
      WHERE id = v_item.variante_id
        AND tenant_id = p_tenant_id;

      INSERT INTO public.movimentacoes_estoque(tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
      VALUES (
        p_tenant_id,
        v_venda.loja_id,
        v_item.variante_id,
        'entrada',
        COALESCE(v_item.quantidade, 0),
        'Retorno por cancelamento da Venda #' || p_venda_id::text
      );
    END IF;

    IF v_item.produto_id IS NOT NULL THEN
      INSERT INTO public.auditoria_estoque(
        tenant_id, loja_id, produto_id, tipo, quantidade,
        saldo_anterior, saldo_posterior, referencia_id, usuario_id
      )
      VALUES (
        p_tenant_id,
        v_venda.loja_id,
        v_item.produto_id,
        'retorno_cancelamento',
        COALESCE(v_item.quantidade, 0),
        COALESCE(v_item.estoque_anterior, 0),
        COALESCE(v_item.estoque_anterior, 0) + COALESCE(v_item.quantidade, 0),
        p_venda_id,
        auth.uid()
      );
    END IF;
  END LOOP;

  -- C) Financeiro: cancela lançamentos vinculados à venda e estorna caixa aberto no mesmo dia.
  UPDATE public.lancamentos_financeiros
  SET status = 'cancelado',
      updated_at = now()
  WHERE venda_id = p_venda_id
    AND tenant_id = p_tenant_id;

  IF v_venda.sessao_id IS NOT NULL THEN
    SELECT * INTO v_sessao
    FROM public.caixa_sessoes
    WHERE id = v_venda.sessao_id
      AND tenant_id = p_tenant_id
    FOR UPDATE;

    IF FOUND
       AND v_sessao.status = 'aberto'
       AND v_sessao.aberto_em::date = CURRENT_DATE THEN
      FOR v_pag IN
        SELECT *
        FROM public.pagamentos_venda
        WHERE venda_id = p_venda_id
          AND tenant_id = p_tenant_id
          AND forma_pagamento NOT IN ('credito_carteira', 'crediario')
          AND COALESCE(valor, 0) > 0
      LOOP
        INSERT INTO public.caixa_movimentacoes(tenant_id, loja_id, sessao_id, tipo, valor, descricao)
        VALUES (
          p_tenant_id,
          v_venda.loja_id,
          v_venda.sessao_id,
          'estorno_cancelamento',
          -ABS(COALESCE(v_pag.valor, 0)),
          'Estorno por cancelamento da Venda #' || p_venda_id::text || ' (' || COALESCE(v_pag.forma_pagamento, 'pagamento') || ')'
        );
      END LOOP;
    END IF;
  END IF;

  -- Devolve crédito usado na carteira do cliente quando a venda foi paga com crédito.
  IF v_venda.cliente_id IS NOT NULL THEN
    SELECT COALESCE(SUM(valor), 0)::integer INTO v_credito_pag_inteiro
    FROM public.pagamentos_venda
    WHERE venda_id = p_venda_id
      AND tenant_id = p_tenant_id
      AND forma_pagamento = 'credito_carteira';

    IF v_credito_pag_inteiro > 0 THEN
      INSERT INTO public.credito_cliente(tenant_id, cliente_id, saldo)
      VALUES (p_tenant_id, v_venda.cliente_id, v_credito_pag_inteiro)
      ON CONFLICT (tenant_id, cliente_id)
      DO UPDATE SET saldo = COALESCE(public.credito_cliente.saldo, 0) + EXCLUDED.saldo,
                    updated_at = now();

      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, venda_id, tipo, valor, motivo)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, 'entrada', v_credito_pag_inteiro, 'Estorno de crédito por cancelamento da venda');
    END IF;
  END IF;

  -- D) Crediário: não deleta parcelas; cancela abertas e transforma parcelas pagas em crédito ao cliente.
  IF v_venda.cliente_id IS NOT NULL THEN
    SELECT COALESCE(SUM(valor), 0) INTO v_credito_pag_numeric
    FROM public.crediario_parcelas
    WHERE venda_id = p_venda_id
      AND tenant_id = p_tenant_id
      AND status = 'pago';

    IF COALESCE(v_credito_pag_numeric, 0) > 0 THEN
      INSERT INTO public.credito_cliente(tenant_id, cliente_id, saldo)
      VALUES (p_tenant_id, v_venda.cliente_id, ROUND(v_credito_pag_numeric)::integer)
      ON CONFLICT (tenant_id, cliente_id)
      DO UPDATE SET saldo = COALESCE(public.credito_cliente.saldo, 0) + EXCLUDED.saldo,
                    updated_at = now();

      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, venda_id, tipo, valor, motivo)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, 'entrada', ROUND(v_credito_pag_numeric)::integer, 'Crédito por parcela paga de venda cancelada');
    END IF;
  END IF;

  UPDATE public.crediario_parcelas
  SET status = 'cancelado',
      updated_at = now()
  WHERE venda_id = p_venda_id
    AND tenant_id = p_tenant_id
    AND status <> 'pago';

  IF v_venda.cliente_id IS NOT NULL THEN
    SELECT COALESCE(SUM(valor), 0)::integer INTO v_credito_pag_inteiro
    FROM public.parcelas_crediario
    WHERE venda_id = p_venda_id
      AND tenant_id = p_tenant_id
      AND status = 'pago';

    IF COALESCE(v_credito_pag_inteiro, 0) > 0 THEN
      INSERT INTO public.credito_cliente(tenant_id, cliente_id, saldo)
      VALUES (p_tenant_id, v_venda.cliente_id, v_credito_pag_inteiro)
      ON CONFLICT (tenant_id, cliente_id)
      DO UPDATE SET saldo = COALESCE(public.credito_cliente.saldo, 0) + EXCLUDED.saldo,
                    updated_at = now();

      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, venda_id, tipo, valor, motivo)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, 'entrada', v_credito_pag_inteiro, 'Crédito por parcela paga de venda cancelada');
    END IF;
  END IF;

  UPDATE public.parcelas_crediario
  SET status = 'cancelado'
  WHERE venda_id = p_venda_id
    AND tenant_id = p_tenant_id
    AND status <> 'pago';

  UPDATE public.vendas_crediario
  SET status = 'cancelado',
      updated_at = now()
  WHERE venda_id = p_venda_id
    AND tenant_id = p_tenant_id
    AND status <> 'pago';

  -- E) Cupom: desfaz uso registrado diretamente na venda ou na tabela de usos.
  v_cupom_id := v_venda.cupom_id;
  IF v_cupom_id IS NULL THEN
    SELECT cupom_id INTO v_cupom_id
    FROM public.cupom_usos
    WHERE venda_id = p_venda_id
      AND tenant_id = p_tenant_id
    ORDER BY used_at DESC
    LIMIT 1;
  END IF;

  IF v_cupom_id IS NOT NULL THEN
    UPDATE public.cupons
    SET usage_count = GREATEST(0, COALESCE(usage_count, 0) - 1),
        updated_at = now()
    WHERE id = v_cupom_id
      AND tenant_id = p_tenant_id;
  END IF;

  -- F) Fidelidade: lança estorno negativo e recalcula saldo do cliente sem apagar lançamentos originais.
  IF v_venda.cliente_id IS NOT NULL THEN
    SELECT COALESCE(SUM(pontos), 0)::integer INTO v_pontos_estornados
    FROM public.fidelidade_movimentos
    WHERE venda_id = p_venda_id
      AND tenant_id = p_tenant_id
      AND cliente_id = v_venda.cliente_id
      AND pontos > 0;

    IF COALESCE(v_pontos_estornados, 0) > 0 THEN
      INSERT INTO public.fidelidade_movimentos(tenant_id, cliente_id, venda_id, pontos, descricao)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, -ABS(v_pontos_estornados), 'Estorno de pontos por cancelamento da venda');

      UPDATE public.clientes
      SET saldo_fidelidade = GREATEST(0, COALESCE(saldo_fidelidade, 0) - ABS(v_pontos_estornados)),
          updated_at = now()
      WHERE id = v_venda.cliente_id
        AND tenant_id = p_tenant_id;
    END IF;

    INSERT INTO public.extrato_fidelidade(cliente_id, venda_id, tipo, valor, pontos, descricao)
    SELECT v_venda.cliente_id, p_venda_id, 'estorno_cancelamento', -ABS(COALESCE(valor, 0)), -ABS(COALESCE(pontos, 0)), 'Estorno por cancelamento da venda'
    FROM public.extrato_fidelidade
    WHERE venda_id = p_venda_id
      AND cliente_id = v_venda.cliente_id
      AND (COALESCE(valor, 0) > 0 OR COALESCE(pontos, 0) > 0);
  END IF;

  -- G) Comissões: preserva histórico e marca como cancelada.
  UPDATE public.comissoes
  SET status = 'cancelada',
      paga = false
  WHERE venda_id = p_venda_id
    AND tenant_id = p_tenant_id;

  -- Marca pagamentos como cancelados para histórico operacional.
  UPDATE public.pagamentos_venda
  SET status = 'cancelado'
  WHERE venda_id = p_venda_id
    AND tenant_id = p_tenant_id;

  -- H) CRM: recalcula agregados do cliente considerando apenas vendas não canceladas.
  IF v_venda.cliente_id IS NOT NULL THEN
    SELECT COALESCE(SUM(total), 0)::integer,
           COUNT(*)::integer,
           MAX(created_at)
    INTO v_total_ativo, v_count_ativo, v_ultima_compra
    FROM public.vendas
    WHERE tenant_id = p_tenant_id
      AND cliente_id = v_venda.cliente_id
      AND status <> 'cancelada';

    UPDATE public.clientes
    SET total_compras = v_total_ativo,
        vendas_count = v_count_ativo,
        ticket_medio = CASE WHEN v_count_ativo > 0 THEN ROUND(v_total_ativo::numeric / v_count_ativo)::integer ELSE 0 END,
        ultima_compra = v_ultima_compra,
        total_acumulado_vendas = GREATEST(0, (v_total_ativo::numeric / 100)),
        updated_at = now()
    WHERE id = v_venda.cliente_id
      AND tenant_id = p_tenant_id;
  END IF;

  -- I) Metas: recalcula progresso denormalizado excluindo vendas canceladas.
  UPDATE public.metas_loja ml
  SET valor_realizado = COALESCE((
    SELECT SUM(v.total)::integer
    FROM public.vendas v
    WHERE v.tenant_id = p_tenant_id
      AND v.loja_id = ml.loja_id
      AND EXTRACT(MONTH FROM v.created_at) = ml.mes
      AND EXTRACT(YEAR FROM v.created_at) = ml.ano
      AND v.status <> 'cancelada'
  ), 0)
  WHERE ml.tenant_id = p_tenant_id;

  UPDATE public.metas_vendedores mv
  SET valor_realizado = COALESCE((
    SELECT SUM(v.total)::integer
    FROM public.vendas v
    WHERE v.tenant_id = p_tenant_id
      AND v.vendedor_id = mv.vendedor_id
      AND EXTRACT(MONTH FROM v.created_at) = mv.mes
      AND EXTRACT(YEAR FROM v.created_at) = mv.ano
      AND v.status <> 'cancelada'
  ), 0)
  WHERE mv.tenant_id = p_tenant_id;

  RETURN jsonb_build_object(
    'ok', true,
    'venda_id', p_venda_id,
    'tenant_id', p_tenant_id,
    'pontos_estornados', COALESCE(v_pontos_estornados, 0),
    'cupom_id', v_cupom_id
  );
EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'Falha ao cancelar venda: %', SQLERRM USING ERRCODE = SQLSTATE;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cancelar_venda_completo(p_venda_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_tenant_id uuid;
BEGIN
  SELECT tenant_id INTO v_tenant_id
  FROM public.vendas
  WHERE id = p_venda_id;

  IF v_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Venda não encontrada';
  END IF;

  PERFORM public.cancelar_venda_completo(p_venda_id, v_tenant_id);
END;
$function$;

REVOKE ALL ON FUNCTION public.cancelar_venda_completo(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancelar_venda_completo(uuid, uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.cancelar_venda_completo(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancelar_venda_completo(uuid, uuid) TO service_role;

REVOKE ALL ON FUNCTION public.cancelar_venda_completo(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancelar_venda_completo(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.cancelar_venda_completo(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancelar_venda_completo(uuid) TO service_role;