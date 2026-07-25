
-- Helper local (macro): checagem "authenticated user pertence ao tenant"
-- Aplicada no início de cada função. service_role e cron não têm auth.uid(),
-- então passam. platform_admin também passa.

CREATE OR REPLACE FUNCTION public.preview_segmento(_tenant_id uuid, _regras jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_match TEXT;
  v_conditions JSONB;
  v_cond JSONB;
  v_field TEXT;
  v_op TEXT;
  v_val TEXT;
  v_val2 TEXT;
  v_where TEXT := '';
  v_clause TEXT;
  v_sep TEXT;
  v_count INTEGER;
  v_nomes TEXT[];
  v_sql TEXT;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_platform_admin()
     AND NOT EXISTS (SELECT 1 FROM public.tenant_members tm
                     WHERE tm.user_id = auth.uid() AND tm.tenant_id = _tenant_id) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE='42501';
  END IF;

  v_match := COALESCE(_regras->>'match', 'all');
  v_conditions := COALESCE(_regras->'conditions', '[]'::jsonb);

  IF jsonb_array_length(v_conditions) = 0 THEN
    SELECT COUNT(*), ARRAY(SELECT nome FROM public.clientes WHERE tenant_id = _tenant_id LIMIT 5)
      INTO v_count, v_nomes
      FROM public.clientes WHERE tenant_id = _tenant_id;
    RETURN jsonb_build_object('count', v_count, 'nomes', to_jsonb(v_nomes));
  END IF;

  IF v_match = 'all' THEN v_sep := ' AND '; ELSE v_sep := ' OR '; END IF;

  FOR v_cond IN SELECT * FROM jsonb_array_elements(v_conditions) LOOP
    v_field := v_cond->>'field';
    v_op    := v_cond->>'op';
    v_val   := v_cond->>'value';
    v_val2  := v_cond->>'value2';

    v_clause := CASE v_field
      WHEN 'ticket_medio'        THEN 'ticket_medio'
      WHEN 'total_gasto'         THEN 'total_compras'
      WHEN 'vendas_count'        THEN 'vendas_count'
      WHEN 'score_rfv'           THEN 'score_rfv'
      WHEN 'saldo_fidelidade'    THEN 'saldo_fidelidade'
      WHEN 'dias_sem_comprar'    THEN 'EXTRACT(DAY FROM (now() - ultima_compra))::integer'
      WHEN 'inadimplente'        THEN 'inadimplente'
      WHEN 'segmento_rfv'        THEN 'segmento'
      WHEN 'aniversario_mes'     THEN 'EXTRACT(MONTH FROM data_nascimento)::integer'
      WHEN 'cidade'              THEN 'LOWER(endereco->>''cidade'')'
      ELSE NULL
    END;

    IF v_clause IS NULL THEN CONTINUE; END IF;

    v_clause := v_clause || CASE v_op
      WHEN 'gt'      THEN ' > ' || quote_literal(v_val::numeric)
      WHEN 'gte'     THEN ' >= ' || quote_literal(v_val::numeric)
      WHEN 'lt'      THEN ' < ' || quote_literal(v_val::numeric)
      WHEN 'lte'     THEN ' <= ' || quote_literal(v_val::numeric)
      WHEN 'eq'      THEN ' = ' || quote_literal(v_val)
      WHEN 'neq'     THEN ' != ' || quote_literal(v_val)
      WHEN 'between' THEN ' BETWEEN ' || quote_literal(v_val::numeric) || ' AND ' || quote_literal(v_val2::numeric)
      WHEN 'is_true' THEN ' = true'
      WHEN 'is_false'THEN ' = false OR ' || v_clause || ' IS NULL'
      ELSE ' = ' || quote_literal(v_val)
    END;

    IF v_where = '' THEN
      v_where := v_clause;
    ELSE
      v_where := v_where || v_sep || v_clause;
    END IF;
  END LOOP;

  FOR v_cond IN SELECT * FROM jsonb_array_elements(v_conditions) LOOP
    v_field := v_cond->>'field';
    v_val   := v_cond->>'value';
    IF v_field = 'categoria_comprada' THEN
      v_clause := 'id IN (SELECT DISTINCT iv.cliente_id FROM itens_venda iv JOIN produtos p ON p.id = iv.produto_id JOIN categorias cat ON cat.id = p.categoria_id WHERE iv.tenant_id = ' || quote_literal(_tenant_id) || ' AND LOWER(cat.nome) = LOWER(' || quote_literal(v_val) || '))';
      IF v_where = '' THEN v_where := v_clause; ELSE v_where := v_where || v_sep || v_clause; END IF;
    ELSIF v_field = 'produto_comprado' THEN
      v_clause := 'id IN (SELECT DISTINCT iv.cliente_id FROM itens_venda iv JOIN produtos p ON p.id = iv.produto_id WHERE iv.tenant_id = ' || quote_literal(_tenant_id) || ' AND LOWER(p.nome) LIKE LOWER(' || quote_literal('%' || v_val || '%') || '))';
      IF v_where = '' THEN v_where := v_clause; ELSE v_where := v_where || v_sep || v_clause; END IF;
    ELSIF v_field = 'forma_pagamento' THEN
      v_clause := 'id IN (SELECT DISTINCT v.cliente_id FROM vendas v JOIN pagamentos_venda pv ON pv.venda_id = v.id WHERE v.tenant_id = ' || quote_literal(_tenant_id) || ' AND LOWER(pv.forma_pagamento) = LOWER(' || quote_literal(v_val) || '))';
      IF v_where = '' THEN v_where := v_clause; ELSE v_where := v_where || v_sep || v_clause; END IF;
    END IF;
  END LOOP;

  v_sql := 'SELECT COUNT(*), ARRAY(SELECT nome FROM public.clientes WHERE tenant_id = ' || quote_literal(_tenant_id);
  IF v_where != '' THEN v_sql := v_sql || ' AND (' || v_where || ')'; END IF;
  v_sql := v_sql || ' LIMIT 5) FROM public.clientes WHERE tenant_id = ' || quote_literal(_tenant_id);
  IF v_where != '' THEN v_sql := v_sql || ' AND (' || v_where || ')'; END IF;

  EXECUTE v_sql INTO v_count, v_nomes;
  RETURN jsonb_build_object('count', COALESCE(v_count, 0), 'nomes', to_jsonb(COALESCE(v_nomes, '{}'::text[])));
EXCEPTION WHEN sqlstate '42501' THEN
  RAISE;
WHEN OTHERS THEN
  RETURN jsonb_build_object('count', 0, 'nomes', '[]'::jsonb, 'error', SQLERRM);
END;
$function$;

CREATE OR REPLACE FUNCTION public.listar_clientes_segmento(_tenant_id uuid, _segmento_id uuid)
 RETURNS TABLE(id uuid, nome text, whatsapp text, total_compras integer, ultima_compra timestamp with time zone, segmento text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_regras JSONB;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_platform_admin()
     AND NOT EXISTS (SELECT 1 FROM public.tenant_members tm
                     WHERE tm.user_id = auth.uid() AND tm.tenant_id = _tenant_id) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE='42501';
  END IF;

  SELECT regras INTO v_regras FROM public.segmentos WHERE id = _segmento_id AND tenant_id = _tenant_id;
  IF v_regras IS NULL THEN RETURN; END IF;

  RETURN QUERY
  SELECT c.id, c.nome, c.whatsapp, c.total_compras, c.ultima_compra, c.segmento
  FROM public.clientes c
  WHERE c.tenant_id = _tenant_id
  LIMIT 200;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_auditar_tenant(_tenant_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _r jsonb := '{}'::jsonb;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_platform_admin()
     AND NOT EXISTS (SELECT 1 FROM public.tenant_members tm
                     WHERE tm.user_id = auth.uid() AND tm.tenant_id = _tenant_id) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE='42501';
  END IF;

  _r := _r || jsonb_build_object('tenant_id', _tenant_id);
  _r := _r || jsonb_build_object('lojas',                        (SELECT count(*) FROM lojas                        WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('tenant_members',               (SELECT count(*) FROM tenant_members               WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('crm_funil_etapas',             (SELECT count(*) FROM crm_funil_etapas             WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('funil_etapas',                 (SELECT count(*) FROM funil_etapas                 WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('categorias',                   (SELECT count(*) FROM categorias                   WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('automacoes',                   (SELECT count(*) FROM automacoes                   WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('metas_parametros',             (SELECT count(*) FROM metas_parametros             WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('custos',                       (SELECT count(*) FROM custos                       WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('role_discount_limits',         (SELECT count(*) FROM role_discount_limits         WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('loja_funcionamento',           (SELECT count(*) FROM loja_funcionamento           WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('financeiro_taxas_maquininhas', (SELECT count(*) FROM financeiro_taxas_maquininhas WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('configuracoes_fidelidade',     (SELECT count(*) FROM configuracoes_fidelidade     WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('catalogo_config',              (SELECT count(*) FROM catalogo_config              WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('configuracoes_nps',            (SELECT count(*) FROM configuracoes_nps            WHERE tenant_id=_tenant_id));
  RETURN _r;
END;
$function$;

CREATE OR REPLACE FUNCTION public.resolve_tenant_plan(_tenant_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_result text;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_platform_admin()
     AND NOT EXISTS (SELECT 1 FROM public.tenant_members tm
                     WHERE tm.user_id = auth.uid() AND tm.tenant_id = _tenant_id) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE='42501';
  END IF;

  WITH sub AS (
    SELECT plan
    FROM public.subscriptions
    WHERE tenant_id = _tenant_id
      AND (
        status IN ('active', 'trialing')
        OR (status = 'canceling' AND current_period_end IS NOT NULL AND current_period_end > now())
      )
    ORDER BY
      CASE lower(plan)
        WHEN 'emp' THEN 3
        WHEN 'empresarial' THEN 3
        WHEN 'pro' THEN 2
        WHEN 'profissional' THEN 2
        WHEN 'start' THEN 1
        WHEN 'starter' THEN 1
        ELSE 0
      END DESC,
      created_at DESC
    LIMIT 1
  )
  SELECT COALESCE(
    (SELECT CASE lower(plan)
              WHEN 'emp' THEN 'empresarial'
              WHEN 'empresarial' THEN 'empresarial'
              WHEN 'pro' THEN 'profissional'
              WHEN 'profissional' THEN 'profissional'
              WHEN 'start' THEN 'starter'
              WHEN 'starter' THEN 'starter'
              ELSE lower(plan)
            END
     FROM sub),
    (SELECT plan FROM public.tenants WHERE id = _tenant_id)
  ) INTO v_result;

  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.recalc_metas_tenant(_tenant_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_platform_admin()
     AND NOT EXISTS (SELECT 1 FROM public.tenant_members tm
                     WHERE tm.user_id = auth.uid() AND tm.tenant_id = _tenant_id) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE='42501';
  END IF;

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
$function$;

CREATE OR REPLACE FUNCTION public.get_or_create_cota_ia(_loja_id uuid)
 RETURNS loja_cotas_ia
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _tenant uuid;
  _mes date := date_trunc('month', now())::date;
  _row public.loja_cotas_ia;
BEGIN
  SELECT tenant_id INTO _tenant FROM public.lojas WHERE id = _loja_id;
  IF _tenant IS NULL THEN RAISE EXCEPTION 'Loja não encontrada'; END IF;

  IF auth.uid() IS NOT NULL AND NOT public.is_platform_admin()
     AND NOT EXISTS (SELECT 1 FROM public.tenant_members tm
                     WHERE tm.user_id = auth.uid() AND tm.tenant_id = _tenant) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE='42501';
  END IF;

  SELECT * INTO _row FROM public.loja_cotas_ia
   WHERE loja_id = _loja_id AND mes_ref = _mes;

  IF _row.id IS NULL THEN
    INSERT INTO public.loja_cotas_ia (tenant_id, loja_id, mes_ref)
    VALUES (_tenant, _loja_id, _mes)
    RETURNING * INTO _row;
  END IF;

  RETURN _row;
END;
$function$;

CREATE OR REPLACE FUNCTION public.registrar_consumo_ia(_loja_id uuid, _tokens_in integer, _tokens_out integer, _custo_brl numeric)
 RETURNS loja_cotas_ia
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _row public.loja_cotas_ia;
  _pct_msgs numeric;
  _pct_custo numeric;
  _tenant uuid;
BEGIN
  SELECT tenant_id INTO _tenant FROM public.lojas WHERE id = _loja_id;
  IF _tenant IS NULL THEN RAISE EXCEPTION 'Loja não encontrada'; END IF;

  IF auth.uid() IS NOT NULL AND NOT public.is_platform_admin()
     AND NOT EXISTS (SELECT 1 FROM public.tenant_members tm
                     WHERE tm.user_id = auth.uid() AND tm.tenant_id = _tenant) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE='42501';
  END IF;

  _row := public.get_or_create_cota_ia(_loja_id);

  UPDATE public.loja_cotas_ia SET
    consumido_mensagens = consumido_mensagens + 1,
    consumido_tokens_in = consumido_tokens_in + _tokens_in,
    consumido_tokens_out = consumido_tokens_out + _tokens_out,
    consumido_custo_brl = consumido_custo_brl + _custo_brl
  WHERE id = _row.id
  RETURNING * INTO _row;

  _pct_msgs := CASE WHEN _row.cota_mensagens > 0
                    THEN _row.consumido_mensagens::numeric / _row.cota_mensagens ELSE 0 END;
  _pct_custo := CASE WHEN _row.cota_custo_brl > 0
                     THEN _row.consumido_custo_brl / _row.cota_custo_brl ELSE 0 END;

  IF _row.status = 'pausada_manual' THEN
    RETURN _row;
  END IF;

  IF (_pct_msgs >= 1 OR _pct_custo >= 1) AND _row.status != 'bloqueada' THEN
    UPDATE public.loja_cotas_ia SET
      status = 'bloqueada',
      bloqueada_em = now(),
      motivo_bloqueio = 'Cota mensal esgotada'
    WHERE id = _row.id RETURNING * INTO _row;
  ELSIF (_pct_msgs >= 0.95 OR _pct_custo >= 0.95) AND NOT _row.alerta_95_enviado THEN
    UPDATE public.loja_cotas_ia SET status = 'aviso_95', alerta_95_enviado = true
    WHERE id = _row.id RETURNING * INTO _row;
  ELSIF (_pct_msgs >= 0.80 OR _pct_custo >= 0.80) AND NOT _row.alerta_80_enviado THEN
    UPDATE public.loja_cotas_ia SET status = 'aviso_80', alerta_80_enviado = true
    WHERE id = _row.id RETURNING * INTO _row;
  END IF;

  RETURN _row;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_admin_dashboard_metrics()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  mrr_total numeric;
  active_tenants int;
  max_slots int;
  trial_count int;
  churn_rate numeric;
  projected_rev numeric;
  result jsonb;
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE='42501';
  END IF;

  SELECT COALESCE(SUM(p.price), 0) INTO mrr_total
  FROM public.tenants t
  JOIN public.plan_prices p ON t.plan = p.plan_name
  WHERE t.status = 'active';

  SELECT COUNT(*) INTO active_tenants FROM public.tenants WHERE status = 'active';

  SELECT COALESCE(max_tenants, 60) INTO max_slots FROM public.platform_settings LIMIT 1;

  SELECT COUNT(*) INTO trial_count FROM public.tenants WHERE status = 'trial';

  SELECT
    CASE
      WHEN COUNT(*) FILTER (WHERE status = 'active') = 0 THEN 0
      ELSE (COUNT(*) FILTER (WHERE status = 'canceled' AND canceled_at > now() - interval '30 days')::numeric /
            NULLIF(COUNT(*) FILTER (WHERE status = 'active' OR (status = 'canceled' AND canceled_at > now() - interval '30 days')), 0)::numeric) * 100
    END INTO churn_rate
  FROM public.tenants;

  projected_rev := mrr_total + (trial_count * 50 * 0.15);

  result := jsonb_build_object(
    'mrr_total', mrr_total,
    'active_tenants', active_tenants,
    'max_slots', max_slots,
    'trial_count', trial_count,
    'churn_rate', ROUND(churn_rate, 2),
    'projected_revenue', projected_rev,
    'revenue_by_plan', (
      SELECT jsonb_agg(plan_data)
      FROM (
        SELECT plan, COUNT(*) as count, SUM(p.price) as value
        FROM public.tenants t
        JOIN public.plan_prices p ON t.plan = p.plan_name
        WHERE t.status = 'active'
        GROUP BY plan
      ) plan_data
    )
  );

  RETURN result;
END;
$function$;
