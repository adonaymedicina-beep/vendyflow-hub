CREATE OR REPLACE FUNCTION public.bater_ponto(_tenant_id uuid, _funcionario_id uuid, _loja_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_agora time := (now() AT TIME ZONE 'America/Sao_Paulo')::time;
  v_reg public.registros_ponto%ROWTYPE;
  v_slot text;
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);

  IF NOT EXISTS (
    SELECT 1 FROM public.funcionarios
    WHERE id = _funcionario_id AND tenant_id = _tenant_id
  ) THEN
    RAISE EXCEPTION 'Funcionário não pertence ao tenant informado';
  END IF;

  SELECT * INTO v_reg FROM public.registros_ponto
  WHERE tenant_id = _tenant_id AND funcionario_id = _funcionario_id AND data = v_hoje
  LIMIT 1;

  IF NOT FOUND THEN
    INSERT INTO public.registros_ponto (tenant_id, funcionario_id, loja_id, data, entrada1)
    VALUES (_tenant_id, _funcionario_id, _loja_id, v_hoje, v_agora)
    RETURNING * INTO v_reg;
    RETURN jsonb_build_object('slot','entrada1','hora',v_agora);
  END IF;

  IF v_reg.entrada1 IS NULL THEN v_slot := 'entrada1';
  ELSIF v_reg.saida1   IS NULL THEN v_slot := 'saida1';
  ELSIF v_reg.entrada2 IS NULL THEN v_slot := 'entrada2';
  ELSIF v_reg.saida2   IS NULL THEN v_slot := 'saida2';
  ELSIF v_reg.entrada3 IS NULL THEN v_slot := 'entrada3';
  ELSIF v_reg.saida3   IS NULL THEN v_slot := 'saida3';
  ELSE
    RETURN jsonb_build_object('erro','Todos os slots do dia já foram preenchidos');
  END IF;

  EXECUTE format('UPDATE public.registros_ponto SET %I = $1 WHERE id = $2', v_slot)
    USING v_agora, v_reg.id;

  RETURN jsonb_build_object('slot', v_slot, 'hora', v_agora);
END;
$function$;