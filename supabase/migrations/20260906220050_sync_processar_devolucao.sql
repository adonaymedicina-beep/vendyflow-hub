-- Auto-gerado por scripts/sync-sql-function.sh a partir de db/functions/processar_devolucao.sql.
-- Não edite este arquivo diretamente — edite db/functions/processar_devolucao.sql e regenere.

-- Mirror canônico de public.processar_devolucao
-- Fonte de verdade: alterar aqui + criar nova migration; nunca editar migration aplicada.

ALTER TABLE public.trocas
  ADD COLUMN IF NOT EXISTS valor_credito integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS processada_em timestamptz;

CREATE OR REPLACE FUNCTION public.processar_devolucao(
  _troca_id uuid,
  _itens jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_troca         public.trocas%ROWTYPE;
  v_valor_credito integer := 0;
  v_item          jsonb;
  v_variante_id   uuid;
  v_qtd           integer;
  v_preco         integer;
  v_venda_qtd     integer;
  v_venda_preco   integer;
  v_loja_id       uuid;
BEGIN
  SELECT * INTO v_troca
  FROM public.trocas
  WHERE id = _troca_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'troca_nao_encontrada' USING ERRCODE = 'P0002';
  END IF;

  PERFORM public.assert_tenant_member(v_troca.tenant_id);

  IF v_troca.status = 'concluida' THEN
    RAISE EXCEPTION 'devolucao_ja_processada' USING ERRCODE = 'P0001';
  END IF;

  IF _itens IS NULL OR jsonb_typeof(_itens) <> 'array' OR jsonb_array_length(_itens) = 0 THEN
    RAISE EXCEPTION 'itens_invalidos' USING ERRCODE = 'P0001';
  END IF;

  IF v_troca.venda_id IS NOT NULL THEN
    SELECT loja_id INTO v_loja_id
      FROM public.vendas
     WHERE id = v_troca.venda_id AND tenant_id = v_troca.tenant_id;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(_itens)
  LOOP
    v_variante_id := NULLIF(v_item->>'variante_id','')::uuid;
    v_qtd         := COALESCE((v_item->>'quantidade')::integer, 0);
    v_preco       := COALESCE((v_item->>'preco_unitario')::integer, 0);

    IF v_qtd <= 0 OR v_preco < 0 THEN
      RAISE EXCEPTION 'item_invalido' USING ERRCODE = 'P0001';
    END IF;

    -- Quantidade e preço vinham do payload sem confronto com a venda original:
    -- quem chamasse a RPC direto podia devolver mais itens do que comprou e/ou
    -- informar um preço maior, gerando crédito de loja do nada. A venda é a
    -- fonte da verdade — o payload só pode devolver MENOS, nunca mais.
    IF v_troca.venda_id IS NOT NULL AND v_variante_id IS NOT NULL THEN
      SELECT SUM(quantidade), MAX(preco_unitario)
        INTO v_venda_qtd, v_venda_preco
        FROM public.itens_venda
       WHERE venda_id = v_troca.venda_id
         AND tenant_id = v_troca.tenant_id
         AND variante_id = v_variante_id;

      IF v_venda_qtd IS NULL THEN
        RAISE EXCEPTION 'item_nao_pertence_a_venda' USING ERRCODE = 'P0001';
      END IF;

      IF v_qtd > v_venda_qtd THEN
        RAISE EXCEPTION 'quantidade_maior_que_a_vendida' USING ERRCODE = 'P0001';
      END IF;

      IF v_preco > COALESCE(v_venda_preco, 0) THEN
        v_preco := COALESCE(v_venda_preco, 0);
      END IF;
    END IF;

    v_valor_credito := v_valor_credito + (v_preco * v_qtd);

    IF v_variante_id IS NOT NULL THEN
      UPDATE public.produto_variantes
         SET estoque = COALESCE(estoque, 0) + v_qtd
       WHERE id = v_variante_id
         AND tenant_id = v_troca.tenant_id;

      -- A devolução alterava produto_variantes.estoque sem registrar
      -- movimentação: o saldo subia e /app/estoque/historico não mostrava a
      -- origem. loja_id é NOT NULL, então só registramos quando dá para
      -- derivá-lo da venda original.
      IF v_loja_id IS NOT NULL THEN
        INSERT INTO public.movimentacoes_estoque(tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
        VALUES (
          v_troca.tenant_id, v_loja_id, v_variante_id, 'entrada', v_qtd,
          'Devolução - Troca #' || substr(v_troca.id::text, 1, 8)
        );
      END IF;
    END IF;
  END LOOP;

  IF v_troca.cliente_id IS NOT NULL AND v_valor_credito > 0 THEN
    INSERT INTO public.credito_movimentos (tenant_id, cliente_id, venda_id, tipo, valor, motivo)
    VALUES (
      v_troca.tenant_id,
      v_troca.cliente_id,
      v_troca.venda_id,
      'entrada',
      v_valor_credito,
      'Crédito por ' || v_troca.tipo || ' - Troca #' || substr(v_troca.id::text, 1, 8)
    );
  END IF;

  UPDATE public.trocas
     SET status         = 'concluida',
         valor_credito  = v_valor_credito,
         processada_em  = now(),
         updated_at     = now()
   WHERE id = _troca_id;

  RETURN jsonb_build_object(
    'troca_id', _troca_id,
    'valor_credito', v_valor_credito
  );
END;
$$;

REVOKE ALL ON FUNCTION public.processar_devolucao(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.processar_devolucao(uuid, jsonb) TO authenticated;
