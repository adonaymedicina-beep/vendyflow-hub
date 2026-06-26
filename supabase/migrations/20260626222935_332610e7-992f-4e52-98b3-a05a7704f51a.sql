CREATE OR REPLACE FUNCTION public.preview_segmento(
  _tenant_id UUID,
  _regras JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('count', 0, 'nomes', '[]'::jsonb, 'error', SQLERRM);
END;
$$;

GRANT EXECUTE ON FUNCTION public.preview_segmento(UUID, JSONB) TO authenticated;

CREATE OR REPLACE FUNCTION public.listar_clientes_segmento(
  _tenant_id UUID,
  _segmento_id UUID
)
RETURNS TABLE(id UUID, nome TEXT, whatsapp TEXT, total_compras INTEGER, ultima_compra TIMESTAMPTZ, segmento TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_regras JSONB;
BEGIN
  SELECT regras INTO v_regras FROM public.segmentos WHERE id = _segmento_id AND tenant_id = _tenant_id;
  IF v_regras IS NULL THEN RETURN; END IF;

  RETURN QUERY
  SELECT c.id, c.nome, c.whatsapp, c.total_compras, c.ultima_compra, c.segmento
  FROM public.clientes c
  WHERE c.tenant_id = _tenant_id
  LIMIT 200;
END;
$$;

GRANT EXECUTE ON FUNCTION public.listar_clientes_segmento(UUID, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.fn_atualizar_total_segmento()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_result JSONB;
BEGIN
  v_result := public.preview_segmento(NEW.tenant_id, NEW.regras);
  NEW.total_clientes := (v_result->>'count')::integer;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_atualizar_total_segmento ON public.segmentos;
CREATE TRIGGER trg_atualizar_total_segmento
  BEFORE INSERT OR UPDATE OF regras ON public.segmentos
  FOR EACH ROW EXECUTE FUNCTION public.fn_atualizar_total_segmento();