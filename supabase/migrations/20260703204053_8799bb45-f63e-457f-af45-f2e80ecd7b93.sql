
ALTER TABLE public.funcionarios ADD COLUMN IF NOT EXISTS jornada_diaria_minutos integer;

ALTER TABLE public.registros_ponto ADD COLUMN IF NOT EXISTS minutos_extra integer NOT NULL DEFAULT 0;
ALTER TABLE public.registros_ponto ADD COLUMN IF NOT EXISTS minutos_deficit integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.rh_jornada_config (
  tenant_id uuid PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  horario_entrada time NOT NULL DEFAULT '08:00',
  horario_saida time NOT NULL DEFAULT '18:00',
  minutos_almoco integer NOT NULL DEFAULT 60,
  tolerancia_minutos integer NOT NULL DEFAULT 10,
  percentual_hora_extra integer NOT NULL DEFAULT 50,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.rh_jornada_config TO authenticated;
GRANT ALL ON public.rh_jornada_config TO service_role;

ALTER TABLE public.rh_jornada_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS isolamento_tenant ON public.rh_jornada_config;
CREATE POLICY isolamento_tenant ON public.rh_jornada_config FOR ALL
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

CREATE OR REPLACE FUNCTION public.fn_calc_horas_ponto()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_ent_exp time; v_sai_exp time; v_almoco int; v_tol int;
  v_first_in time; v_last_out time;
  v_gross int; v_worked int := 0; v_expected int; v_override int; v_diff int;
BEGIN
  SELECT COALESCE(jc.horario_entrada,'08:00'::time),
         COALESCE(jc.horario_saida,'18:00'::time),
         COALESCE(jc.minutos_almoco,60),
         COALESCE(jc.tolerancia_minutos,10)
    INTO v_ent_exp, v_sai_exp, v_almoco, v_tol
    FROM (SELECT 1) x
    LEFT JOIN public.rh_jornada_config jc ON jc.tenant_id = NEW.tenant_id;

  v_first_in := NEW.entrada1;
  v_last_out := COALESCE(NEW.saida3, NEW.saida2, NEW.saida1);

  IF v_first_in IS NULL OR v_last_out IS NULL OR v_last_out <= v_first_in THEN
    NEW.total_horas := 0; NEW.horas_extras := 0;
    NEW.minutos_extra := 0; NEW.minutos_deficit := 0;
    RETURN NEW;
  END IF;

  v_gross := (EXTRACT(EPOCH FROM (v_last_out - v_first_in))/60)::int;
  IF v_gross > 360 THEN
    v_worked := GREATEST(0, v_gross - v_almoco);
  ELSE
    v_worked := v_gross;
  END IF;

  SELECT jornada_diaria_minutos INTO v_override FROM public.funcionarios WHERE id = NEW.funcionario_id;
  IF v_override IS NOT NULL AND v_override > 0 THEN
    v_expected := v_override;
  ELSE
    v_expected := GREATEST(0, (EXTRACT(EPOCH FROM (v_sai_exp - v_ent_exp))/60)::int - v_almoco);
  END IF;

  v_diff := v_worked - v_expected;

  IF v_diff > v_tol THEN
    NEW.minutos_extra := v_diff; NEW.minutos_deficit := 0;
  ELSIF v_diff < -v_tol THEN
    NEW.minutos_extra := 0; NEW.minutos_deficit := -v_diff;
  ELSE
    NEW.minutos_extra := 0; NEW.minutos_deficit := 0;
  END IF;

  NEW.total_horas := ROUND(v_worked/60.0, 2);
  NEW.horas_extras := ROUND(NEW.minutos_extra/60.0, 2);
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_calc_horas_ponto ON public.registros_ponto;
CREATE TRIGGER trg_calc_horas_ponto
  BEFORE INSERT OR UPDATE ON public.registros_ponto
  FOR EACH ROW EXECUTE FUNCTION public.fn_calc_horas_ponto();

UPDATE public.registros_ponto SET entrada1 = entrada1;

CREATE OR REPLACE FUNCTION public.gerar_folha_pagamento(
  _funcionario_id uuid, _mes integer, _ano integer,
  _bonus integer DEFAULT 0, _outros_descontos integer DEFAULT 0
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _f record; _tenant uuid; _inicio date; _fim date;
  _min_extra int := 0; _min_deficit int := 0;
  _horas_extra numeric := 0; _horas_deficit numeric := 0;
  _valor_hora numeric := 0; _pct int := 50;
  _valor_extras int := 0; _valor_desc_atraso int := 0;
  _comissoes_total int := 0; _proventos int := 0;
  _inss int := 0; _irrf int := 0; _base numeric := 0;
  _deducoes int := 0; _liquido int := 0; _folha_id uuid; _existing uuid;
  _horas_trab numeric := 0;
BEGIN
  SELECT * INTO _f FROM public.funcionarios WHERE id = _funcionario_id;
  IF _f IS NULL THEN RAISE EXCEPTION 'Funcionário não encontrado'; END IF;
  _tenant := _f.tenant_id;
  PERFORM public.assert_tenant_member(_tenant);

  SELECT id INTO _existing FROM public.folhas_pagamento
    WHERE funcionario_id = _funcionario_id AND mes = _mes AND ano = _ano;
  IF _existing IS NOT NULL THEN
    RAISE EXCEPTION 'Folha já existe para este mês';
  END IF;

  _inicio := make_date(_ano, _mes, 1);
  _fim := (_inicio + interval '1 month - 1 day')::date;

  SELECT COALESCE(SUM(total_horas),0), COALESCE(SUM(minutos_extra),0), COALESCE(SUM(minutos_deficit),0)
    INTO _horas_trab, _min_extra, _min_deficit
    FROM public.registros_ponto
    WHERE funcionario_id = _funcionario_id AND data BETWEEN _inicio AND _fim;

  _horas_extra := _min_extra / 60.0;
  _horas_deficit := _min_deficit / 60.0;

  SELECT COALESCE(percentual_hora_extra,50) INTO _pct
    FROM public.rh_jornada_config WHERE tenant_id = _tenant;
  IF _pct IS NULL THEN _pct := 50; END IF;

  _valor_hora := COALESCE(_f.salario_base,0)::numeric / 220.0;
  _valor_extras := ROUND(_horas_extra * _valor_hora * (1 + _pct/100.0))::int;
  _valor_desc_atraso := ROUND(_horas_deficit * _valor_hora)::int;

  SELECT COALESCE(SUM(valor),0) INTO _comissoes_total
    FROM public.comissoes
    WHERE vendedor_id = _funcionario_id AND tenant_id = _tenant
      AND status = 'pendente' AND created_at::date BETWEEN _inicio AND _fim;

  _proventos := COALESCE(_f.salario_base,0) + _valor_extras + _comissoes_total + COALESCE(_bonus,0);

  _base := _proventos / 100.0;
  IF _base <= 1412 THEN _inss := ROUND(_base*0.075*100);
  ELSIF _base <= 2666.68 THEN _inss := ROUND((1412*0.075 + (_base-1412)*0.09)*100);
  ELSIF _base <= 4000.03 THEN _inss := ROUND((1412*0.075 + 1254.68*0.09 + (_base-2666.68)*0.12)*100);
  ELSIF _base <= 7786.02 THEN _inss := ROUND((1412*0.075 + 1254.68*0.09 + 1333.35*0.12 + (_base-4000.03)*0.14)*100);
  ELSE _inss := 95178; END IF;

  _base := (_proventos - _inss) / 100.0;
  IF _base <= 2259.20 THEN _irrf := 0;
  ELSIF _base <= 2826.65 THEN _irrf := GREATEST(0, ROUND((_base*0.075 - 169.44)*100));
  ELSIF _base <= 3751.05 THEN _irrf := GREATEST(0, ROUND((_base*0.15 - 381.44)*100));
  ELSIF _base <= 4664.68 THEN _irrf := GREATEST(0, ROUND((_base*0.225 - 662.77)*100));
  ELSE _irrf := GREATEST(0, ROUND((_base*0.275 - 896.00)*100)); END IF;

  _deducoes := _inss + _irrf + _valor_desc_atraso + COALESCE(_outros_descontos,0);
  _liquido := _proventos - _deducoes;

  INSERT INTO public.folhas_pagamento(
    tenant_id, funcionario_id, mes, ano, salario_base,
    horas_trabalhadas, horas_extras, valor_horas_extras,
    comissoes, outros_proventos, total_proventos,
    inss, irrf, vale_transporte, vale_refeicao, outras_deducoes,
    total_deducoes, salario_liquido, status
  ) VALUES (
    _tenant, _funcionario_id, _mes, _ano, _f.salario_base,
    _horas_trab, _horas_extra, _valor_extras,
    _comissoes_total, COALESCE(_bonus,0), _proventos,
    _inss, _irrf, 0, 0, _valor_desc_atraso + COALESCE(_outros_descontos,0),
    _deducoes, _liquido, 'rascunho'
  ) RETURNING id INTO _folha_id;

  INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor) VALUES
    (_folha_id, _tenant, 'provento', 'Salário base', NULL, _f.salario_base);
  IF _valor_extras > 0 THEN
    INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor)
    VALUES (_folha_id, _tenant, 'provento', 'Horas extras ('||_pct||'%)', ROUND(_horas_extra,2)::text||'h', _valor_extras);
  END IF;
  IF _comissoes_total > 0 THEN
    INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor)
    VALUES (_folha_id, _tenant, 'provento', 'Comissões sobre vendas', _mes||'/'||_ano, _comissoes_total);
  END IF;
  IF COALESCE(_bonus,0) > 0 THEN
    INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor)
    VALUES (_folha_id, _tenant, 'provento', 'Bônus', NULL, _bonus);
  END IF;

  INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor) VALUES
    (_folha_id, _tenant, 'deducao', 'INSS', NULL, _inss),
    (_folha_id, _tenant, 'deducao', 'IRRF', NULL, _irrf);
  IF _valor_desc_atraso > 0 THEN
    INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor)
    VALUES (_folha_id, _tenant, 'deducao', 'Atrasos/faltas', ROUND(_horas_deficit,2)::text||'h', _valor_desc_atraso);
  END IF;
  IF COALESCE(_outros_descontos,0) > 0 THEN
    INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor)
    VALUES (_folha_id, _tenant, 'deducao', 'Outros descontos', NULL, _outros_descontos);
  END IF;

  UPDATE public.comissoes SET status='pago', paga=true, data_pagamento=now()
    WHERE vendedor_id=_funcionario_id AND tenant_id=_tenant
      AND status='pendente' AND created_at::date BETWEEN _inicio AND _fim;

  RETURN jsonb_build_object('ok', true, 'folha_id', _folha_id,
    'proventos', _proventos, 'deducoes', _deducoes, 'liquido', _liquido,
    'horas_extras', _horas_extra, 'horas_deficit', _horas_deficit, 'comissoes', _comissoes_total);
END $$;

REVOKE ALL ON FUNCTION public.gerar_folha_pagamento(uuid, integer, integer, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gerar_folha_pagamento(uuid, integer, integer, integer, integer) TO authenticated;
