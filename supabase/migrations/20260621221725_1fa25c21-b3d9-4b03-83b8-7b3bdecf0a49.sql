
CREATE OR REPLACE FUNCTION public.gerar_folha_pagamento(_funcionario_id uuid, _mes int, _ano int)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _f record;
  _tenant uuid;
  _inicio date;
  _fim date;
  _horas_normais numeric := 0;
  _horas_extras numeric := 0;
  _valor_hora numeric := 0;
  _valor_extras integer := 0;
  _comissoes_total integer := 0;
  _proventos integer := 0;
  _inss integer := 0;
  _irrf integer := 0;
  _base_irrf numeric := 0;
  _deducoes integer := 0;
  _liquido integer := 0;
  _folha_id uuid;
  _existing uuid;
BEGIN
  SELECT * INTO _f FROM public.funcionarios WHERE id = _funcionario_id;
  IF _f IS NULL THEN RAISE EXCEPTION 'Funcionário não encontrado'; END IF;
  _tenant := _f.tenant_id;
  PERFORM public.assert_tenant_member(_tenant);

  SELECT id INTO _existing FROM public.folhas_pagamento
    WHERE funcionario_id = _funcionario_id AND mes = _mes AND ano = _ano;
  IF _existing IS NOT NULL THEN
    RAISE EXCEPTION 'Folha já existe para este mês (status pode ser editado)';
  END IF;

  _inicio := make_date(_ano, _mes, 1);
  _fim := (_inicio + interval '1 month - 1 day')::date;

  -- Horas trabalhadas
  SELECT COALESCE(SUM(total_horas),0), COALESCE(SUM(horas_extras),0)
    INTO _horas_normais, _horas_extras
    FROM public.registros_ponto
    WHERE funcionario_id = _funcionario_id
      AND data BETWEEN _inicio AND _fim;

  -- Valor hora: salário base / (carga semanal * 4.33)
  IF COALESCE(_f.carga_horaria_semanal, 44) > 0 THEN
    _valor_hora := _f.salario_base::numeric / (_f.carga_horaria_semanal * 4.33);
  END IF;

  -- Horas extras a 50%
  _valor_extras := (_horas_extras * _valor_hora * 1.5)::integer;

  -- Comissões pendentes do mês
  SELECT COALESCE(SUM(valor),0) INTO _comissoes_total
    FROM public.comissoes
    WHERE vendedor_id = _funcionario_id
      AND tenant_id = _tenant
      AND status = 'pendente'
      AND created_at::date BETWEEN _inicio AND _fim;

  _proventos := COALESCE(_f.salario_base,0) + _valor_extras + _comissoes_total;

  -- INSS 2024 (em centavos, faixas: 1412, 2666.68, 4000.03, 7786.02)
  _base_irrf := _proventos / 100.0;
  IF _base_irrf <= 1412 THEN
    _inss := ROUND(_base_irrf * 0.075 * 100);
  ELSIF _base_irrf <= 2666.68 THEN
    _inss := ROUND((1412*0.075 + (_base_irrf-1412)*0.09) * 100);
  ELSIF _base_irrf <= 4000.03 THEN
    _inss := ROUND((1412*0.075 + 1254.68*0.09 + (_base_irrf-2666.68)*0.12) * 100);
  ELSIF _base_irrf <= 7786.02 THEN
    _inss := ROUND((1412*0.075 + 1254.68*0.09 + 1333.35*0.12 + (_base_irrf-4000.03)*0.14) * 100);
  ELSE
    _inss := 95178; -- teto INSS 2024
  END IF;

  -- IRRF sobre proventos - INSS
  _base_irrf := (_proventos - _inss) / 100.0;
  IF _base_irrf <= 2259.20 THEN
    _irrf := 0;
  ELSIF _base_irrf <= 2826.65 THEN
    _irrf := GREATEST(0, ROUND((_base_irrf*0.075 - 169.44)*100));
  ELSIF _base_irrf <= 3751.05 THEN
    _irrf := GREATEST(0, ROUND((_base_irrf*0.15 - 381.44)*100));
  ELSIF _base_irrf <= 4664.68 THEN
    _irrf := GREATEST(0, ROUND((_base_irrf*0.225 - 662.77)*100));
  ELSE
    _irrf := GREATEST(0, ROUND((_base_irrf*0.275 - 896.00)*100));
  END IF;

  _deducoes := _inss + _irrf;
  _liquido := _proventos - _deducoes;

  INSERT INTO public.folhas_pagamento(
    tenant_id, funcionario_id, mes, ano, salario_base,
    horas_trabalhadas, horas_extras, valor_horas_extras,
    comissoes, outros_proventos, total_proventos,
    inss, irrf, vale_transporte, vale_refeicao, outras_deducoes,
    total_deducoes, salario_liquido, status
  ) VALUES (
    _tenant, _funcionario_id, _mes, _ano, _f.salario_base,
    _horas_normais, _horas_extras, _valor_extras,
    _comissoes_total, 0, _proventos,
    _inss, _irrf, 0, 0, 0,
    _deducoes, _liquido, 'rascunho'
  ) RETURNING id INTO _folha_id;

  -- Itens detalhados
  INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor) VALUES
    (_folha_id, _tenant, 'provento', 'Salário base', _f.carga_horaria_semanal||'h/sem', _f.salario_base);
  IF _valor_extras > 0 THEN
    INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor)
      VALUES (_folha_id, _tenant, 'provento', 'Horas extras (50%)', _horas_extras::text||'h', _valor_extras);
  END IF;
  IF _comissoes_total > 0 THEN
    INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor)
      VALUES (_folha_id, _tenant, 'provento', 'Comissões sobre vendas', _mes||'/'||_ano, _comissoes_total);
  END IF;
  INSERT INTO public.itens_folha_pagamento(folha_id, tenant_id, tipo, descricao, referencia, valor) VALUES
    (_folha_id, _tenant, 'desconto', 'INSS', NULL, _inss),
    (_folha_id, _tenant, 'desconto', 'IRRF', NULL, _irrf);

  -- Vincula comissões à folha (marca como pagas)
  UPDATE public.comissoes
    SET status = 'paga', paga = true, data_pagamento = now()
    WHERE vendedor_id = _funcionario_id
      AND tenant_id = _tenant
      AND status = 'pendente'
      AND created_at::date BETWEEN _inicio AND _fim;

  RETURN jsonb_build_object(
    'ok', true,
    'folha_id', _folha_id,
    'proventos', _proventos,
    'deducoes', _deducoes,
    'liquido', _liquido,
    'horas_normais', _horas_normais,
    'horas_extras', _horas_extras,
    'comissoes', _comissoes_total
  );
END;
$$;
