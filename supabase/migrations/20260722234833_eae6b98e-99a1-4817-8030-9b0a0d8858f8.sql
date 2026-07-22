CREATE OR REPLACE FUNCTION public.finalizar_inventario(_contagem_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _c record;
  _it record;
  _ajustes integer := 0;
  _estoque_atual integer;
  _delta integer;
BEGIN
  SELECT * INTO _c FROM public.inventario_contagens WHERE id = _contagem_id;
  IF _c IS NULL THEN RAISE EXCEPTION 'Contagem não encontrada'; END IF;
  PERFORM public.assert_tenant_member(_c.tenant_id);
  IF _c.status = 'concluida' THEN RAISE EXCEPTION 'Contagem já concluída'; END IF;

  FOR _it IN
    SELECT * FROM public.inventario_contagem_itens
    WHERE contagem_id = _contagem_id AND quantidade_final IS NOT NULL
  LOOP
    IF _it.quantidade_final <> _it.saldo_sistema THEN
      _delta := _it.quantidade_final - _it.saldo_sistema;

      SELECT estoque INTO _estoque_atual
        FROM public.produto_variantes
        WHERE id = _it.variante_id AND tenant_id = _c.tenant_id
        FOR UPDATE;

      UPDATE public.produto_variantes
        SET estoque = _estoque_atual + _delta
        WHERE id = _it.variante_id AND tenant_id = _c.tenant_id;

      INSERT INTO public.movimentacoes_estoque(tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
      VALUES (_c.tenant_id, _c.loja_id, _it.variante_id, 'ajuste',
              _delta,
              'Auditoria de estoque #' || _contagem_id);

      _ajustes := _ajustes + 1;
    END IF;
  END LOOP;

  UPDATE public.inventario_contagens
    SET status = 'concluida', finalizado_em = now(),
        total_divergencias = _ajustes
    WHERE id = _contagem_id;

  RETURN jsonb_build_object('ok', true, 'ajustes', _ajustes);
END;
$function$;