CREATE OR REPLACE FUNCTION public.baixar_parcela_crediario(
  _parcela_id uuid,
  _forma text,
  _sessao_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _parcela record;
  _valor_cents integer;
  _loja_id uuid;
  _sessao record;
  _formas_validas text[] := ARRAY['dinheiro','pix','debito','credito','credito_vista','transferencia'];
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;

  IF _parcela_id IS NULL THEN
    RAISE EXCEPTION 'parcela_id é obrigatório';
  END IF;

  IF _forma IS NULL OR NOT (_forma = ANY(_formas_validas)) THEN
    RAISE EXCEPTION 'Forma de pagamento inválida: %', _forma;
  END IF;

  -- Trava a parcela
  SELECT * INTO _parcela
    FROM public.crediario_parcelas
   WHERE id = _parcela_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Parcela não encontrada';
  END IF;

  PERFORM public.assert_tenant_member(_parcela.tenant_id);

  IF _parcela.status = 'pago' THEN
    RAISE EXCEPTION 'Parcela já está paga';
  END IF;
  IF _parcela.status = 'cancelado' THEN
    RAISE EXCEPTION 'Parcela cancelada não pode ser baixada';
  END IF;

  -- crediario_parcelas.valor é armazenado em centavos (mesmo sendo numeric).
  _valor_cents := _parcela.valor::integer;
  IF _valor_cents <= 0 THEN
    RAISE EXCEPTION 'Valor da parcela inválido';
  END IF;

  -- Descobre a loja pela venda (se houver)
  IF _parcela.venda_id IS NOT NULL THEN
    SELECT loja_id INTO _loja_id
      FROM public.vendas
     WHERE id = _parcela.venda_id AND tenant_id = _parcela.tenant_id;
  END IF;

  -- Baixa a parcela
  UPDATE public.crediario_parcelas
     SET status = 'pago',
         data_pagamento = now(),
         updated_at = now()
   WHERE id = _parcela_id;

  -- Receita no financeiro
  INSERT INTO public.lancamentos_financeiros(
    tenant_id, tipo, valor, descricao, categoria,
    data_pagamento, venda_id, loja_id, status, metodo_pagamento
  ) VALUES (
    _parcela.tenant_id, 'receita', _valor_cents,
    'Recebimento crediário - Parcela ' || _parcela.numero_parcela ||
      CASE WHEN _parcela.venda_id IS NOT NULL
           THEN ' - Venda #' || upper(right(_parcela.venda_id::text, 8))
           ELSE '' END,
    'Crediário',
    now(), _parcela.venda_id, _loja_id, 'pago', _forma
  );

  -- Caixa físico só para dinheiro com sessão aberta válida
  IF _forma = 'dinheiro' AND _sessao_id IS NOT NULL THEN
    SELECT * INTO _sessao
      FROM public.caixa_sessoes
     WHERE id = _sessao_id
       AND tenant_id = _parcela.tenant_id
       AND status = 'aberto'
     FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Sessão de caixa inválida ou fechada';
    END IF;

    INSERT INTO public.caixa_movimentacoes(
      tenant_id, loja_id, sessao_id, tipo, valor, descricao
    ) VALUES (
      _parcela.tenant_id, _sessao.loja_id, _sessao.id, 'entrada', _valor_cents,
      'Recebimento crediário - Parcela ' || _parcela.numero_parcela ||
        CASE WHEN _parcela.venda_id IS NOT NULL
             THEN ' - Venda #' || upper(right(_parcela.venda_id::text, 8))
             ELSE '' END
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'parcela_id', _parcela_id,
    'valor', _valor_cents,
    'forma', _forma
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.baixar_parcela_crediario(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.baixar_parcela_crediario(uuid, text, uuid) TO authenticated;