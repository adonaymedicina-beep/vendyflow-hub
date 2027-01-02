-- Contagem de estoque: dá baixa em variações que não foram encontradas na contagem.
-- "Baixa" = zera o estoque (com movimentação de ajuste, para auditoria) e arquiva a variação;
-- se o produto ficar sem nenhuma variação ativa, o produto também é arquivado.
-- Nada é apagado do banco: o histórico de vendas continua íntegro e dá para reativar.
CREATE OR REPLACE FUNCTION public.baixar_variantes_contagem(
  _variante_ids uuid[],
  _motivo text DEFAULT 'Contagem: não encontrada no estoque físico'
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _tenant uuid := public.my_tenant_id();
  _loja uuid;
  v record;
  _baixadas int := 0;
  _pecas int := 0;
  _produtos int := 0;
  _pids uuid[] := '{}';
BEGIN
  IF _tenant IS NULL THEN RAISE EXCEPTION 'acesso negado'; END IF;
  PERFORM public.fn_exigir_papel(_tenant, array['admin','gerente']);
  IF _variante_ids IS NULL OR cardinality(_variante_ids) = 0 THEN
    RETURN jsonb_build_object('variacoes_baixadas', 0, 'pecas_baixadas', 0, 'produtos_arquivados', 0);
  END IF;

  SELECT id INTO _loja FROM public.lojas WHERE tenant_id = _tenant ORDER BY created_at ASC LIMIT 1;
  IF _loja IS NULL THEN RAISE EXCEPTION 'loja não encontrada para o tenant'; END IF;

  FOR v IN
    SELECT id, produto_id, COALESCE(estoque, 0) AS estoque
      FROM public.produto_variantes
     WHERE id = ANY(_variante_ids) AND tenant_id = _tenant AND COALESCE(ativo, true)
     FOR UPDATE
  LOOP
    IF v.estoque <> 0 THEN
      INSERT INTO public.movimentacoes_estoque (tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
      VALUES (_tenant, _loja, v.id, 'ajuste', -v.estoque, _motivo);
    END IF;
    UPDATE public.produto_variantes
       SET estoque = 0, etiquetas_pendentes = 0, ativo = false
     WHERE id = v.id;
    _baixadas := _baixadas + 1;
    _pecas := _pecas + v.estoque;
    IF NOT (v.produto_id = ANY(_pids)) THEN _pids := _pids || v.produto_id; END IF;
  END LOOP;

  UPDATE public.produtos p SET ativo = false
   WHERE p.id = ANY(_pids) AND p.tenant_id = _tenant AND COALESCE(p.ativo, true)
     AND NOT EXISTS (
       SELECT 1 FROM public.produto_variantes x
        WHERE x.produto_id = p.id AND COALESCE(x.ativo, true)
     );
  GET DIAGNOSTICS _produtos = ROW_COUNT;

  RETURN jsonb_build_object(
    'variacoes_baixadas', _baixadas,
    'pecas_baixadas', _pecas,
    'produtos_arquivados', _produtos
  );
END;
$$;

REVOKE ALL ON FUNCTION public.baixar_variantes_contagem(uuid[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.baixar_variantes_contagem(uuid[], text) TO authenticated;
