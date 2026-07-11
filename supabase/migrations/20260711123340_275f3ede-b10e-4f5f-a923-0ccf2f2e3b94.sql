-- 1) produto_variantes.ativo — para soft-delete de variantes com histórico
ALTER TABLE public.produto_variantes
  ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS produto_variantes_produto_ativo_idx
  ON public.produto_variantes (produto_id) WHERE ativo = true;

-- 2) Trocar CASCADE por RESTRICT nas 4 tabelas de histórico
ALTER TABLE public.itens_venda
  DROP CONSTRAINT IF EXISTS itens_venda_variante_id_fkey,
  ADD CONSTRAINT itens_venda_variante_id_fkey
    FOREIGN KEY (variante_id) REFERENCES public.produto_variantes(id)
    ON DELETE RESTRICT;

ALTER TABLE public.movimentacoes_estoque
  DROP CONSTRAINT IF EXISTS movimentacoes_estoque_variante_id_fkey,
  ADD CONSTRAINT movimentacoes_estoque_variante_id_fkey
    FOREIGN KEY (variante_id) REFERENCES public.produto_variantes(id)
    ON DELETE RESTRICT;

ALTER TABLE public.inventario_contagem_itens
  DROP CONSTRAINT IF EXISTS inventario_contagem_itens_variante_id_fkey,
  ADD CONSTRAINT inventario_contagem_itens_variante_id_fkey
    FOREIGN KEY (variante_id) REFERENCES public.produto_variantes(id)
    ON DELETE RESTRICT;

ALTER TABLE public.compras_itens
  DROP CONSTRAINT IF EXISTS compras_itens_variante_id_fkey,
  ADD CONSTRAINT compras_itens_variante_id_fkey
    FOREIGN KEY (variante_id) REFERENCES public.produto_variantes(id)
    ON DELETE RESTRICT;

-- 3) RPC transacional para salvar produto + variantes preservando IDs
--    Payload:
--    {
--      "produto_id": uuid | null,          -- null = create
--      "tenant_id":  uuid,                 -- validado contra tenant_members
--      "loja_id":    uuid | null,
--      "produto":    { nome, sku, preco_venda, preco_custo, unidade_medida,
--                      origem_mercadoria, ncm?, csosn? },
--      "variantes":  [
--         { id?, nome, cor, tamanho, estoque, estoque_minimo,
--           estoque_alterado: boolean }    -- true = usuário mexeu no campo
--      ]
--    }
--    Comportamento:
--      - Variantes com id: UPDATE (mantém uuid). Se estoque_alterado e delta != 0,
--        insere linha em movimentacoes_estoque tipo='ajuste'.
--      - Variantes sem id: INSERT.
--      - Variantes existentes ausentes do payload: marcadas ativo=false (soft delete).
CREATE OR REPLACE FUNCTION public.salvar_produto(_payload jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _tenant_id      uuid := (_payload->>'tenant_id')::uuid;
  _produto_id     uuid := NULLIF(_payload->>'produto_id','')::uuid;
  _loja_id        uuid := NULLIF(_payload->>'loja_id','')::uuid;
  _produto        jsonb := _payload->'produto';
  _variantes      jsonb := COALESCE(_payload->'variantes','[]'::jsonb);
  _uid            uuid := auth.uid();
  _v              jsonb;
  _var_id         uuid;
  _keep_ids       uuid[] := '{}';
  _estoque_atual  int;
  _estoque_novo   int;
  _delta          int;
  _mov_loja       uuid;
BEGIN
  IF _tenant_id IS NULL THEN
    RAISE EXCEPTION 'tenant_id obrigatório';
  END IF;

  -- Autorização: usuário deve pertencer ao tenant
  IF NOT EXISTS (
    SELECT 1 FROM public.tenant_members
    WHERE tenant_id = _tenant_id AND user_id = _uid
  ) THEN
    RAISE EXCEPTION 'Acesso negado ao tenant';
  END IF;

  -- Produto: update ou insert
  IF _produto_id IS NULL THEN
    INSERT INTO public.produtos (
      tenant_id, loja_id, ativo,
      nome, sku, preco_venda, preco_custo, unidade_medida, origem_mercadoria,
      ncm, csosn
    )
    VALUES (
      _tenant_id, _loja_id, true,
      _produto->>'nome',
      _produto->>'sku',
      COALESCE((_produto->>'preco_venda')::int, 0),
      COALESCE((_produto->>'preco_custo')::int, 0),
      COALESCE(_produto->>'unidade_medida','UN'),
      COALESCE((_produto->>'origem_mercadoria')::int, 0),
      NULLIF(_produto->>'ncm',''),
      NULLIF(_produto->>'csosn','')
    )
    RETURNING id INTO _produto_id;
  ELSE
    -- Confirma que o produto pertence ao tenant antes de alterar
    IF NOT EXISTS (
      SELECT 1 FROM public.produtos
      WHERE id = _produto_id AND tenant_id = _tenant_id
    ) THEN
      RAISE EXCEPTION 'Produto não pertence ao tenant';
    END IF;

    UPDATE public.produtos SET
      nome              = _produto->>'nome',
      sku               = _produto->>'sku',
      preco_venda       = COALESCE((_produto->>'preco_venda')::int, 0),
      preco_custo       = COALESCE((_produto->>'preco_custo')::int, 0),
      unidade_medida    = COALESCE(_produto->>'unidade_medida','UN'),
      origem_mercadoria = COALESCE((_produto->>'origem_mercadoria')::int, 0),
      ncm               = COALESCE(NULLIF(_produto->>'ncm',''), ncm),
      csosn             = COALESCE(NULLIF(_produto->>'csosn',''), csosn)
    WHERE id = _produto_id;
  END IF;

  -- Loja para eventual movimentação: prefere loja da variante/produto
  SELECT loja_id INTO _mov_loja FROM public.produtos WHERE id = _produto_id;
  _mov_loja := COALESCE(_loja_id, _mov_loja);

  -- Iterar variantes
  FOR _v IN SELECT * FROM jsonb_array_elements(_variantes)
  LOOP
    _var_id := NULLIF(_v->>'id','')::uuid;
    _estoque_novo := COALESCE((_v->>'estoque')::int, 0);

    IF _var_id IS NULL THEN
      -- Nova variante
      INSERT INTO public.produto_variantes (
        tenant_id, produto_id, nome, cor, tamanho, estoque, estoque_minimo, ativo
      )
      VALUES (
        _tenant_id, _produto_id,
        COALESCE(_v->>'nome',''),
        _v->>'cor',
        _v->>'tamanho',
        _estoque_novo,
        COALESCE((_v->>'estoque_minimo')::int, 0),
        true
      )
      RETURNING id INTO _var_id;
    ELSE
      -- Variante existente: garante que pertence ao produto/tenant
      SELECT estoque INTO _estoque_atual
      FROM public.produto_variantes
      WHERE id = _var_id AND produto_id = _produto_id AND tenant_id = _tenant_id;

      IF _estoque_atual IS NULL AND NOT EXISTS (
        SELECT 1 FROM public.produto_variantes
        WHERE id = _var_id AND produto_id = _produto_id AND tenant_id = _tenant_id
      ) THEN
        RAISE EXCEPTION 'Variante % não pertence ao produto', _var_id;
      END IF;

      -- Atualiza metadados; só toca estoque se explicitamente alterado
      IF COALESCE((_v->>'estoque_alterado')::boolean, false) THEN
        _delta := _estoque_novo - COALESCE(_estoque_atual, 0);
        UPDATE public.produto_variantes SET
          nome           = COALESCE(_v->>'nome', nome),
          cor            = _v->>'cor',
          tamanho        = _v->>'tamanho',
          estoque        = _estoque_novo,
          estoque_minimo = COALESCE((_v->>'estoque_minimo')::int, estoque_minimo),
          ativo          = true
        WHERE id = _var_id;

        IF _delta <> 0 AND _mov_loja IS NOT NULL THEN
          INSERT INTO public.movimentacoes_estoque (
            tenant_id, loja_id, variante_id, tipo, quantidade, motivo, created_by
          ) VALUES (
            _tenant_id, _mov_loja, _var_id, 'ajuste', _delta,
            'Ajuste manual via edição de produto', _uid
          );
        END IF;
      ELSE
        UPDATE public.produto_variantes SET
          nome           = COALESCE(_v->>'nome', nome),
          cor            = _v->>'cor',
          tamanho        = _v->>'tamanho',
          estoque_minimo = COALESCE((_v->>'estoque_minimo')::int, estoque_minimo),
          ativo          = true
        WHERE id = _var_id;
      END IF;
    END IF;

    _keep_ids := array_append(_keep_ids, _var_id);
  END LOOP;

  -- Variantes removidas na UI: soft-delete
  UPDATE public.produto_variantes
     SET ativo = false
   WHERE produto_id = _produto_id
     AND tenant_id  = _tenant_id
     AND ativo      = true
     AND NOT (id = ANY(_keep_ids));

  RETURN _produto_id;
END;
$$;

REVOKE ALL ON FUNCTION public.salvar_produto(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.salvar_produto(jsonb) TO authenticated;