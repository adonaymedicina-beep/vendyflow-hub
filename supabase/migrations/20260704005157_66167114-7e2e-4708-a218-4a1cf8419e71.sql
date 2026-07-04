
CREATE OR REPLACE FUNCTION public.reabrir_caixa(p_sessao_id uuid)
RETURNS public.caixa_sessoes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sessao public.caixa_sessoes;
  v_uid uuid := auth.uid();
  v_role text;
  v_conflito uuid;
  v_dia date;
  v_snapshot jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sem permissão';
  END IF;

  SELECT * INTO v_sessao FROM public.caixa_sessoes WHERE id = p_sessao_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sessão não encontrada';
  END IF;

  SELECT role INTO v_role
  FROM public.tenant_members
  WHERE tenant_id = v_sessao.tenant_id AND user_id = v_uid
  LIMIT 1;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Sem permissão';
  END IF;

  IF v_role NOT IN ('admin','owner') THEN
    RAISE EXCEPTION 'Apenas administradores podem reabrir o caixa';
  END IF;

  IF v_sessao.status <> 'fechado' THEN
    RAISE EXCEPTION 'Somente caixas fechados podem ser reabertos';
  END IF;

  v_dia := (v_sessao.aberto_em AT TIME ZONE 'UTC')::date;

  SELECT id INTO v_conflito
  FROM public.caixa_sessoes
  WHERE loja_id = v_sessao.loja_id
    AND id <> v_sessao.id
    AND (aberto_em AT TIME ZONE 'UTC')::date = v_dia
    AND aberto_em > v_sessao.aberto_em
  LIMIT 1;
  IF v_conflito IS NOT NULL THEN
    RAISE EXCEPTION 'Apenas a última sessão do dia pode ser reaberta';
  END IF;

  SELECT id INTO v_conflito
  FROM public.caixa_sessoes
  WHERE loja_id = v_sessao.loja_id AND status = 'aberto'
  LIMIT 1;
  IF v_conflito IS NOT NULL THEN
    RAISE EXCEPTION 'Já existe um caixa aberto nesta loja';
  END IF;

  v_snapshot := jsonb_build_object(
    'acao', 'reabertura',
    'em', now(),
    'por', v_uid,
    'snapshot', jsonb_build_object(
      'fechado_em', v_sessao.fechado_em,
      'saldo_final', v_sessao.saldo_final,
      'saldo_declarado', v_sessao.saldo_declarado,
      'diferenca', v_sessao.diferenca
    )
  );

  UPDATE public.caixa_sessoes
  SET status = 'aberto',
      reaberto_em = now(),
      reaberto_por = v_uid,
      audit_log = COALESCE(audit_log, '[]'::jsonb) || jsonb_build_array(v_snapshot)
  WHERE id = v_sessao.id
  RETURNING * INTO v_sessao;

  RETURN v_sessao;
END;
$$;

GRANT EXECUTE ON FUNCTION public.reabrir_caixa(uuid) TO authenticated;
