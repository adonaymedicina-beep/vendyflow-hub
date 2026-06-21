
-- 1. Trigger: gerar comissão automática ao concluir venda
CREATE OR REPLACE FUNCTION public.gerar_comissao_venda()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_percentual numeric;
  v_valor_comissao integer;
BEGIN
  IF NEW.vendedor_id IS NULL OR NEW.total IS NULL OR NEW.total <= 0 THEN
    RETURN NEW;
  END IF;

  IF NEW.status NOT IN ('concluida', 'concluída', 'finalizada', 'paga') THEN
    RETURN NEW;
  END IF;

  -- Evita duplicidade
  IF EXISTS (SELECT 1 FROM public.comissoes WHERE venda_id = NEW.id) THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(comissao_percentual, 0) INTO v_percentual
  FROM public.funcionarios
  WHERE id = NEW.vendedor_id AND tenant_id = NEW.tenant_id;

  IF v_percentual IS NULL OR v_percentual <= 0 THEN
    RETURN NEW;
  END IF;

  v_valor_comissao := ROUND(NEW.total * v_percentual / 100.0);

  INSERT INTO public.comissoes (tenant_id, vendedor_id, venda_id, valor, status, paga)
  VALUES (NEW.tenant_id, NEW.vendedor_id, NEW.id, v_valor_comissao, 'pendente', false);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_gerar_comissao_venda ON public.vendas;
CREATE TRIGGER trg_gerar_comissao_venda
AFTER INSERT OR UPDATE OF status ON public.vendas
FOR EACH ROW EXECUTE FUNCTION public.gerar_comissao_venda();

-- 2. Função: recalcular valor_realizado das metas (loja + vendedor) de um tenant
CREATE OR REPLACE FUNCTION public.recalc_metas_tenant(_tenant_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Metas de loja
  UPDATE public.metas_loja ml
  SET valor_realizado = COALESCE((
    SELECT SUM(v.total)::integer
    FROM public.vendas v
    WHERE v.tenant_id = _tenant_id
      AND v.loja_id = ml.loja_id
      AND EXTRACT(MONTH FROM v.created_at) = ml.mes
      AND EXTRACT(YEAR FROM v.created_at) = ml.ano
      AND v.status IN ('concluida','concluída','finalizada','paga')
  ), 0)
  WHERE ml.tenant_id = _tenant_id;

  -- Metas de vendedor
  UPDATE public.metas_vendedores mv
  SET valor_realizado = COALESCE((
    SELECT SUM(v.total)::integer
    FROM public.vendas v
    WHERE v.tenant_id = _tenant_id
      AND v.vendedor_id = mv.vendedor_id
      AND EXTRACT(MONTH FROM v.created_at) = mv.mes
      AND EXTRACT(YEAR FROM v.created_at) = mv.ano
      AND v.status IN ('concluida','concluída','finalizada','paga')
  ), 0)
  WHERE mv.tenant_id = _tenant_id;
END;
$$;

-- 3. Função: registrar batida de ponto (próximo slot livre do dia)
CREATE OR REPLACE FUNCTION public.bater_ponto(_tenant_id uuid, _funcionario_id uuid, _loja_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hoje date := CURRENT_DATE;
  v_agora time := CURRENT_TIME;
  v_reg public.registros_ponto%ROWTYPE;
  v_slot text;
BEGIN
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
$$;

GRANT EXECUTE ON FUNCTION public.recalc_metas_tenant(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bater_ponto(uuid, uuid, uuid) TO authenticated;
