-- Ficha do produto: "Permitir reserva por 48 h" pela vitrine online.
ALTER TABLE public.produtos ADD COLUMN IF NOT EXISTS vitrine_reserva boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.fn_reservar_peca_core(_tenant uuid, _loja uuid, _variante uuid, _cliente uuid, _nome text, _tel text, _qtd integer, _sinal integer, _horas integer, _origem text, _obs text, _user uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v record; v_res integer; v_id uuid; v_exp timestamptz := now() + make_interval(hours => greatest(coalesce(_horas,48),1));
BEGIN
  SELECT pv.id, pv.estoque, pv.produto_id, pv.nome, pv.cor, pv.tamanho, p.nome AS produto, p.vitrine_reserva INTO v
  FROM public.produto_variantes pv JOIN public.produtos p ON p.id = pv.produto_id
  WHERE pv.id = _variante AND pv.tenant_id = _tenant FOR UPDATE OF pv;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'erro', 'Peça não encontrada'); END IF;
  IF coalesce(_origem,'balcao') = 'vitrine' AND NOT coalesce(v.vitrine_reserva, true) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'Esta peça não aceita reserva pela vitrine');
  END IF;
  SELECT coalesce(sum(quantidade),0) INTO v_res FROM public.reservas_pecas WHERE variante_id = _variante AND status = 'ativa' AND expira_em > now();
  IF v.estoque - v_res < greatest(coalesce(_qtd,1),1) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'Sem estoque disponível', 'disponivel', greatest(v.estoque - v_res, 0));
  END IF;
  INSERT INTO public.reservas_pecas (tenant_id, loja_id, variante_id, produto_id, cliente_id, cliente_nome, cliente_telefone, quantidade, sinal_centavos, expira_em, origem, observacao, criado_por)
  VALUES (_tenant, _loja, _variante, v.produto_id, _cliente, _nome, _tel, greatest(coalesce(_qtd,1),1), greatest(coalesce(_sinal,0),0), v_exp, coalesce(_origem,'balcao'), _obs, _user)
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('ok', true, 'reserva_id', v_id, 'expira_em', v_exp, 'produto', v.produto, 'cor', v.cor, 'tamanho', v.tamanho);
END $function$;
