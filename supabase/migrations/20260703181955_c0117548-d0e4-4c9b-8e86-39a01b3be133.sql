
CREATE EXTENSION IF NOT EXISTS pgcrypto;

ALTER TABLE public.funcionarios ADD COLUMN IF NOT EXISTS ponto_senha_hash text;

CREATE OR REPLACE FUNCTION public.fn_only_digits(_t text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT regexp_replace(COALESCE(_t,''), '[^0-9]', '', 'g');
$$;

CREATE OR REPLACE FUNCTION public.fn_set_ponto_senha_inicial()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.ponto_senha_hash IS NULL AND public.fn_only_digits(NEW.cpf) <> '' THEN
    NEW.ponto_senha_hash := crypt(public.fn_only_digits(NEW.cpf), gen_salt('bf'));
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_set_ponto_senha_inicial ON public.funcionarios;
CREATE TRIGGER trg_set_ponto_senha_inicial
BEFORE INSERT ON public.funcionarios
FOR EACH ROW EXECUTE FUNCTION public.fn_set_ponto_senha_inicial();

UPDATE public.funcionarios
SET ponto_senha_hash = crypt(public.fn_only_digits(cpf), gen_salt('bf'))
WHERE ponto_senha_hash IS NULL AND public.fn_only_digits(cpf) <> '';

CREATE OR REPLACE FUNCTION public.bater_ponto_terminal(_tenant_id uuid, _cpf text, _senha text, _loja_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_func public.funcionarios%ROWTYPE;
  v_reg public.registros_ponto%ROWTYPE;
  v_hoje date := CURRENT_DATE;
  v_agora time := CURRENT_TIME;
  v_slot text;
  v_ultima_batida time;
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);
  IF public.fn_only_digits(_cpf) = '' OR COALESCE(_senha,'') = '' THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'Informe CPF e senha');
  END IF;
  SELECT * INTO v_func FROM public.funcionarios
    WHERE tenant_id = _tenant_id
      AND public.fn_only_digits(cpf) = public.fn_only_digits(_cpf)
      AND status = 'ativo'
    LIMIT 1;
  IF NOT FOUND OR v_func.ponto_senha_hash IS NULL
     OR v_func.ponto_senha_hash <> crypt(_senha, v_func.ponto_senha_hash) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'CPF ou senha inválidos');
  END IF;
  SELECT * INTO v_reg FROM public.registros_ponto
    WHERE tenant_id = _tenant_id AND funcionario_id = v_func.id AND data = v_hoje LIMIT 1;
  IF FOUND THEN
    v_ultima_batida := GREATEST(
      COALESCE(v_reg.saida3, '00:00'::time), COALESCE(v_reg.entrada3, '00:00'::time),
      COALESCE(v_reg.saida2, '00:00'::time), COALESCE(v_reg.entrada2, '00:00'::time),
      COALESCE(v_reg.saida1, '00:00'::time), COALESCE(v_reg.entrada1, '00:00'::time)
    );
    IF v_ultima_batida > '00:00'::time AND (v_agora - v_ultima_batida) < interval '1 minute' THEN
      RETURN jsonb_build_object('ok', false, 'erro', 'Aguarde ao menos 1 minuto entre registros', 'nome', v_func.nome);
    END IF;
  END IF;
  IF v_reg.id IS NULL THEN
    INSERT INTO public.registros_ponto (tenant_id, funcionario_id, loja_id, data, entrada1)
    VALUES (_tenant_id, v_func.id, _loja_id, v_hoje, v_agora);
    PERFORM public.log_audit_action(_tenant_id, 'bater_ponto', 'registros_ponto', v_func.id::text, jsonb_build_object('slot','entrada1','hora',v_agora));
    RETURN jsonb_build_object('ok', true, 'slot', 'entrada1', 'hora', v_agora, 'nome', v_func.nome);
  END IF;
  IF    v_reg.entrada1 IS NULL THEN v_slot := 'entrada1';
  ELSIF v_reg.saida1   IS NULL THEN v_slot := 'saida1';
  ELSIF v_reg.entrada2 IS NULL THEN v_slot := 'entrada2';
  ELSIF v_reg.saida2   IS NULL THEN v_slot := 'saida2';
  ELSIF v_reg.entrada3 IS NULL THEN v_slot := 'entrada3';
  ELSIF v_reg.saida3   IS NULL THEN v_slot := 'saida3';
  ELSE  RETURN jsonb_build_object('ok', false, 'erro', 'Todos os registros do dia já foram preenchidos', 'nome', v_func.nome);
  END IF;
  EXECUTE format('UPDATE public.registros_ponto SET %I = $1 WHERE id = $2', v_slot) USING v_agora, v_reg.id;
  PERFORM public.log_audit_action(_tenant_id, 'bater_ponto', 'registros_ponto', v_func.id::text, jsonb_build_object('slot',v_slot,'hora',v_agora));
  RETURN jsonb_build_object('ok', true, 'slot', v_slot, 'hora', v_agora, 'nome', v_func.nome);
END $$;

REVOKE ALL ON FUNCTION public.bater_ponto_terminal(uuid, text, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bater_ponto_terminal(uuid, text, text, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.trocar_senha_ponto(_tenant_id uuid, _cpf text, _senha_atual text, _nova_senha text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_func public.funcionarios%ROWTYPE;
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);
  IF length(COALESCE(_nova_senha,'')) < 4 THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'A nova senha deve ter ao menos 4 caracteres');
  END IF;
  SELECT * INTO v_func FROM public.funcionarios
    WHERE tenant_id = _tenant_id AND public.fn_only_digits(cpf) = public.fn_only_digits(_cpf) AND status = 'ativo' LIMIT 1;
  IF NOT FOUND OR v_func.ponto_senha_hash IS NULL
     OR v_func.ponto_senha_hash <> crypt(_senha_atual, v_func.ponto_senha_hash) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'CPF ou senha atual inválidos');
  END IF;
  UPDATE public.funcionarios SET ponto_senha_hash = crypt(_nova_senha, gen_salt('bf')) WHERE id = v_func.id;
  RETURN jsonb_build_object('ok', true);
END $$;

REVOKE ALL ON FUNCTION public.trocar_senha_ponto(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.trocar_senha_ponto(uuid, text, text, text) TO authenticated;
