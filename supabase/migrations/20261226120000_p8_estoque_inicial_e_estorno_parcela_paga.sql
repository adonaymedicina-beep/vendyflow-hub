-- P8: (a) salvar_produto registra movimentação de entrada para o estoque inicial de variante nova;
-- (b) cancelar_venda_completo devolve no caixa os recebimentos de parcelas de crediário já pagas.
DO $mig$
DECLARE
  v_def text;
  v_anchor text;
  v_add text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO v_def FROM pg_proc p
   WHERE p.proname = 'salvar_produto' AND p.pronamespace = 'public'::regnamespace;
  v_anchor := 'RETURNING id INTO _var_id;';
  IF v_def IS NULL OR position(v_anchor in v_def) = 0 THEN RAISE EXCEPTION 'salvar_produto: âncora não encontrada'; END IF;
  v_add := $q$RETURNING id INTO _var_id;

      IF _estoque_novo > 0 AND _mov_loja IS NOT NULL THEN
        INSERT INTO public.movimentacoes_estoque (
          tenant_id, loja_id, variante_id, tipo, quantidade, motivo, created_by
        ) VALUES (
          _tenant_id, _mov_loja, _var_id, 'entrada', _estoque_novo, 'Estoque inicial do cadastro', _uid
        );
      END IF;$q$;
  EXECUTE replace(v_def, v_anchor, v_add);

  SELECT pg_get_functiondef(p.oid) INTO v_def FROM pg_proc p
   WHERE p.proname = 'cancelar_venda_completo' AND p.pronamespace = 'public'::regnamespace
     AND pg_get_function_identity_arguments(p.oid) = 'p_venda_id uuid, p_tenant_id uuid, p_motivo text';
  v_anchor := 'PERFORM public.reverter_cupom_venda(p_venda_id, p_tenant_id);';
  IF v_def IS NULL OR position(v_anchor in v_def) = 0 THEN RAISE EXCEPTION 'cancelar_venda_completo: âncora não encontrada'; END IF;
  v_add := $q$-- P8: recebimentos de parcelas de crediário já pagas também voltam ao cliente
  IF v_sessao_alvo IS NULL AND EXISTS (
       SELECT 1 FROM public.lancamentos_financeiros
        WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND categoria = 'Crediário'
          AND tipo = 'receita' AND valor > 0 AND metodo_pagamento = 'dinheiro') THEN
    RAISE EXCEPTION 'Abra o caixa desta loja para registrar a devolução do dinheiro e cancele novamente';
  END IF;
  IF v_sessao_alvo IS NOT NULL THEN
    FOR v_pag IN SELECT metodo_pagamento AS forma_pagamento, valor FROM public.lancamentos_financeiros
                  WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND categoria = 'Crediário'
                    AND tipo = 'receita' AND valor > 0
                    AND metodo_pagamento IN ('dinheiro','pix','debito','credito','credito_vista') LOOP
      INSERT INTO public.caixa_movimentacoes(tenant_id, loja_id, sessao_id, tipo, valor, descricao)
      VALUES (p_tenant_id, v_venda.loja_id, v_sessao_alvo, 'estorno_cancelamento', v_pag.valor,
              'Estorno recebimento crediário Venda #' || p_venda_id::text || ' (' || v_pag.forma_pagamento || ')');
    END LOOP;
  END IF;

  PERFORM public.reverter_cupom_venda(p_venda_id, p_tenant_id);$q$;
  EXECUTE replace(v_def, v_anchor, v_add);
END
$mig$;
