-- Painel "Hoje", inteligência de negócio e relatórios por WhatsApp.
-- Valores monetários em centavos. Datas no fuso de Brasília.

CREATE OR REPLACE FUNCTION public.fn_painel_hoje_core(_tenant uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_fat bigint; v_n int; v_ontem bigint; v_mes bigint; v_meta_mes bigint; v_dias_rest int; v_meta_dia bigint;
  v_prox jsonb; v_aniv jsonb; v_inat jsonb;
BEGIN
  SELECT coalesce(sum(total),0), count(*) INTO v_fat, v_n FROM public.vendas
   WHERE tenant_id = _tenant AND status = 'finalizada' AND (created_at AT TIME ZONE 'America/Sao_Paulo')::date = hoje;
  SELECT coalesce(sum(total),0) INTO v_ontem FROM public.vendas
   WHERE tenant_id = _tenant AND status = 'finalizada' AND (created_at AT TIME ZONE 'America/Sao_Paulo')::date = hoje - 1;
  SELECT coalesce(sum(total),0) INTO v_mes FROM public.vendas
   WHERE tenant_id = _tenant AND status = 'finalizada' AND (created_at AT TIME ZONE 'America/Sao_Paulo')::date >= date_trunc('month', hoje)::date;
  SELECT coalesce(sum(valor_meta),0)::bigint INTO v_meta_mes FROM public.metas
   WHERE tenant_id = _tenant AND ativo AND vendedora_id IS NULL AND tipo_periodo = 'mes' AND data_inicio <= hoje AND data_fim >= hoje;
  SELECT count(*) INTO v_dias_rest FROM generate_series(hoje, (date_trunc('month', hoje) + interval '1 month - 1 day')::date, interval '1 day') d WHERE extract(isodow FROM d) <> 7;
  v_meta_dia := CASE WHEN v_meta_mes > 0 THEN (greatest(v_meta_mes - (v_mes - v_fat), 0) / greatest(v_dias_rest,1))::bigint ELSE 0 END;

  SELECT coalesce(jsonb_agg(x), '[]') INTO v_prox FROM (
    SELECT id, nome, whatsapp, proxima_compra_prevista::date AS data, total_compras FROM public.clientes
    WHERE tenant_id = _tenant AND aceita_marketing AND proxima_compra_prevista IS NOT NULL AND proxima_compra_prevista::date BETWEEN hoje AND hoje + 7
    ORDER BY proxima_compra_prevista LIMIT 8) x;
  SELECT coalesce(jsonb_agg(x), '[]') INTO v_aniv FROM (
    SELECT id, nome, whatsapp, to_char(data_nascimento,'DD/MM') AS data FROM public.clientes
    WHERE tenant_id = _tenant AND data_nascimento IS NOT NULL
      AND to_char(data_nascimento,'MM-DD') IN (to_char(hoje,'MM-DD'), to_char(hoje+1,'MM-DD'), to_char(hoje+2,'MM-DD'), to_char(hoje+3,'MM-DD'))
    LIMIT 8) x;
  SELECT coalesce(jsonb_agg(x), '[]') INTO v_inat FROM (
    SELECT id, nome, whatsapp, (hoje - (ultima_compra AT TIME ZONE 'America/Sao_Paulo')::date) AS dias_sem_comprar, total_compras FROM public.clientes
    WHERE tenant_id = _tenant AND aceita_marketing AND ultima_compra IS NOT NULL
      AND (ultima_compra AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN hoje - 120 AND hoje - 45
    ORDER BY total_compras DESC NULLS LAST LIMIT 8) x;

  RETURN jsonb_build_object(
    'data', hoje,
    'vendas_hoje', jsonb_build_object('qtd', v_n, 'faturamento', v_fat, 'ticket', CASE WHEN v_n > 0 THEN v_fat / v_n ELSE 0 END, 'ontem', v_ontem),
    'meta', jsonb_build_object('mes', v_meta_mes, 'realizado_mes', v_mes, 'dia', v_meta_dia, 'pct_dia', CASE WHEN v_meta_dia > 0 THEN round(v_fat * 100.0 / v_meta_dia, 1) END, 'dias_restantes', v_dias_rest),
    'clientes', jsonb_build_object('previsao_recompra', v_prox, 'aniversarios', v_aniv, 'inativos_valiosos', v_inat),
    'contas', jsonb_build_object(
      'receber_hoje', (SELECT jsonb_build_object('qtd', count(*), 'valor', coalesce(sum(valor),0)) FROM public.crediario_parcelas WHERE tenant_id = _tenant AND status IN ('pendente','enviado','vencido') AND data_vencimento <= hoje),
      'receber_amanha', (SELECT jsonb_build_object('qtd', count(*), 'valor', coalesce(sum(valor),0)) FROM public.crediario_parcelas WHERE tenant_id = _tenant AND status IN ('pendente','enviado') AND data_vencimento = hoje + 1),
      'pagar', (SELECT jsonb_build_object('qtd', count(*), 'valor', coalesce(sum(valor),0)) FROM public.lancamentos_financeiros WHERE tenant_id = _tenant AND tipo = 'despesa' AND status = 'pendente' AND data_vencimento <= hoje + 1)),
    'estoque', jsonb_build_object(
      'ruptura', (SELECT count(*) FROM public.produto_variantes WHERE tenant_id = _tenant AND ativo AND estoque_minimo > 0 AND estoque <= estoque_minimo),
      'capital_parado', (SELECT coalesce(sum(pv.estoque * p.preco_custo),0) FROM public.produto_variantes pv JOIN public.produtos p ON p.id = pv.produto_id
                         WHERE pv.tenant_id = _tenant AND pv.ativo AND pv.estoque > 0 AND NOT EXISTS (SELECT 1 FROM public.itens_venda i WHERE i.produto_id = p.id AND i.created_at > now() - interval '90 days'))),
    'reservas', jsonb_build_object(
      'ativas', (SELECT count(*) FROM public.reservas_pecas WHERE tenant_id = _tenant AND status = 'ativa' AND expira_em > now()),
      'expirando_24h', (SELECT count(*) FROM public.reservas_pecas WHERE tenant_id = _tenant AND status = 'ativa' AND expira_em BETWEEN now() AND now() + interval '24 hours')),
    'lista_espera', (SELECT count(*) FROM public.lista_espera WHERE tenant_id = _tenant AND status = 'aguardando'),
    'whatsapp', jsonb_build_object(
      'conectado', public.fn_tenant_tem_whatsapp(_tenant),
      'fila_pendente', (SELECT count(*) FROM public.fila_mensagens WHERE tenant_id = _tenant AND status = 'pendente'),
      'erros_7d', (SELECT count(*) FROM public.fila_mensagens WHERE tenant_id = _tenant AND status = 'erro' AND created_at > now() - interval '7 days')),
    'erros_app_24h', (SELECT count(*) FROM public.app_errors WHERE tenant_id = _tenant AND created_at > now() - interval '24 hours')
  );
END $$;

CREATE OR REPLACE FUNCTION public.painel_hoje(_tenant uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  RETURN public.fn_painel_hoje_core(_tenant);
END $$;

CREATE OR REPLACE FUNCTION public.bi_indicadores(_tenant uuid, _de date, _ate date) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_vendas int; v_receita bigint; v_itens bigint; v_cohort int; v_recompra int; v_ltv numeric; v_custo bigint;
  v_taxas bigint; v_regua jsonb; v_cat jsonb; v_cup jsonb; v_conv jsonb; v_inad jsonb; v_nps numeric; v_csat numeric;
  v_giro numeric; v_cob numeric; v_unid_vend bigint; v_estq bigint;
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  SELECT count(*), coalesce(sum(total),0) INTO v_vendas, v_receita FROM public.vendas
   WHERE tenant_id = _tenant AND status = 'finalizada' AND (created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate;
  SELECT coalesce(sum(i.quantidade),0), coalesce(sum(i.custo_unitario * i.quantidade),0) INTO v_itens, v_custo
   FROM public.itens_venda i JOIN public.vendas v ON v.id = i.venda_id
   WHERE i.tenant_id = _tenant AND v.status = 'finalizada' AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate;
  SELECT coalesce(sum(pv.taxa_valor),0) INTO v_taxas FROM public.pagamentos_venda pv JOIN public.vendas v ON v.id = pv.venda_id
   WHERE pv.tenant_id = _tenant AND v.status = 'finalizada' AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate;

  WITH ps AS (SELECT cliente_id, created_at, row_number() OVER (PARTITION BY cliente_id ORDER BY created_at) rn
              FROM public.vendas WHERE tenant_id = _tenant AND status = 'finalizada' AND cliente_id IS NOT NULL),
       p1 AS (SELECT cliente_id, created_at d1 FROM ps WHERE rn = 1 AND created_at <= now() - interval '60 days'),
       p2 AS (SELECT cliente_id, created_at d2 FROM ps WHERE rn = 2)
  SELECT count(*), count(*) FILTER (WHERE p2.d2 IS NOT NULL AND p2.d2 <= p1.d1 + interval '60 days') INTO v_cohort, v_recompra
  FROM p1 LEFT JOIN p2 ON p2.cliente_id = p1.cliente_id;

  SELECT coalesce(avg(m),0) INTO v_ltv FROM (
    SELECT v.cliente_id, sum(i.total - i.custo_unitario * i.quantidade) AS m FROM public.itens_venda i JOIN public.vendas v ON v.id = i.venda_id
    WHERE i.tenant_id = _tenant AND v.status = 'finalizada' AND v.cliente_id IS NOT NULL GROUP BY v.cliente_id) x;

  SELECT coalesce(jsonb_agg(jsonb_build_object('categoria', categoria, 'receita', receita, 'custo', custo, 'margem_pct', CASE WHEN receita > 0 THEN round((receita - custo) * 100.0 / receita, 1) END) ORDER BY receita DESC), '[]') INTO v_cat FROM (
    SELECT coalesce(c.nome,'Sem categoria') categoria, sum(i.total)::bigint receita, sum(i.custo_unitario * i.quantidade)::bigint custo
    FROM public.itens_venda i JOIN public.vendas v ON v.id = i.venda_id JOIN public.produtos p ON p.id = i.produto_id LEFT JOIN public.categorias c ON c.id = p.categoria_id
    WHERE i.tenant_id = _tenant AND v.status = 'finalizada' AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate GROUP BY 1) y;

  SELECT coalesce(jsonb_agg(jsonb_build_object('gatilho', gatilho, 'envios', envios, 'compraram_7d', compraram, 'receita', receita) ORDER BY receita DESC), '[]') INTO v_regua FROM (
    SELECT e.gatilho, count(*) envios,
           count(DISTINCT v.cliente_id) FILTER (WHERE v.id IS NOT NULL) compraram, coalesce(sum(v.total),0)::bigint receita
    FROM public.automacao_envios e
    LEFT JOIN public.vendas v ON v.tenant_id = e.tenant_id AND v.cliente_id = e.cliente_id AND v.status = 'finalizada' AND v.created_at BETWEEN e.created_at AND e.created_at + interval '7 days'
    WHERE e.tenant_id = _tenant AND (e.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate GROUP BY e.gatilho) z;

  SELECT jsonb_build_object('usos', count(*), 'desconto', coalesce(sum(discount_amount),0)) INTO v_cup FROM public.cupom_usos
   WHERE tenant_id = _tenant AND (used_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate;

  SELECT jsonb_build_object('conversas', count(*), 'compraram_7d', count(*) FILTER (WHERE EXISTS (
           SELECT 1 FROM public.vendas v WHERE v.tenant_id = _tenant AND v.cliente_id = c.cliente_id AND v.status = 'finalizada' AND v.created_at BETWEEN c.created_at AND c.created_at + interval '7 days'))) INTO v_conv
  FROM public.lubot_conversas c WHERE c.tenant_id = _tenant AND (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate;

  SELECT jsonb_build_object('carteira', coalesce(sum(valor) FILTER (WHERE status IN ('pendente','enviado','vencido')),0),
                            'vencido', coalesce(sum(valor) FILTER (WHERE status = 'vencido'),0)) INTO v_inad FROM public.crediario_parcelas WHERE tenant_id = _tenant;

  SELECT coalesce(avg(nota),0) INTO v_nps FROM public.nps_respostas WHERE tenant_id = _tenant AND nota IS NOT NULL AND (created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate;
  SELECT coalesce(avg(nota),0) INTO v_csat FROM public.csat_respostas WHERE tenant_id = _tenant AND (created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate;

  SELECT coalesce(sum(i.quantidade),0) INTO v_unid_vend FROM public.itens_venda i JOIN public.vendas v ON v.id = i.venda_id WHERE i.tenant_id = _tenant AND v.status = 'finalizada' AND v.created_at > now() - interval '90 days';
  SELECT coalesce(sum(estoque),0) INTO v_estq FROM public.produto_variantes WHERE tenant_id = _tenant AND ativo;
  v_giro := CASE WHEN v_estq > 0 THEN round(v_unid_vend::numeric / v_estq, 2) END;
  v_cob := CASE WHEN v_unid_vend > 0 THEN round(v_estq::numeric / (v_unid_vend / 90.0), 0) END;

  RETURN jsonb_build_object(
    'periodo', jsonb_build_object('de', _de, 'ate', _ate),
    'vendas', v_vendas, 'receita', v_receita,
    'ticket_medio', CASE WHEN v_vendas > 0 THEN v_receita / v_vendas ELSE 0 END,
    'itens_por_venda', CASE WHEN v_vendas > 0 THEN round(v_itens::numeric / v_vendas, 2) ELSE 0 END,
    'margem_bruta_pct', CASE WHEN v_receita > 0 THEN round((v_receita - v_custo) * 100.0 / v_receita, 1) END,
    'margem_liquida_pct', CASE WHEN v_receita > 0 THEN round((v_receita - v_custo - v_taxas) * 100.0 / v_receita, 1) END,
    'taxas_maquininha', v_taxas,
    'recompra_60d', jsonb_build_object('coorte', v_cohort, 'voltaram', v_recompra, 'pct', CASE WHEN v_cohort > 0 THEN round(v_recompra * 100.0 / v_cohort, 1) END),
    'ltv_medio_margem', round(v_ltv)::bigint,
    'giro_90d', v_giro, 'cobertura_dias', v_cob,
    'margem_por_categoria', v_cat, 'receita_por_regua', v_regua, 'cupons', v_cup, 'conversao_whatsapp', v_conv,
    'crediario', v_inad || jsonb_build_object('inadimplencia_pct', CASE WHEN (v_inad->>'carteira')::numeric > 0 THEN round((v_inad->>'vencido')::numeric * 100 / (v_inad->>'carteira')::numeric, 1) END),
    'nps_medio', round(v_nps, 1), 'csat_medio', round(v_csat, 2)
  );
END $$;

CREATE OR REPLACE FUNCTION public.bi_clientes(_tenant uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  RETURN jsonb_build_object(
    'base_total', (SELECT count(*) FROM public.clientes WHERE tenant_id = _tenant),
    'com_compra', (SELECT count(*) FROM public.clientes WHERE tenant_id = _tenant AND ultima_compra IS NOT NULL),
    'ativos_90d', (SELECT count(*) FROM public.clientes WHERE tenant_id = _tenant AND ultima_compra > now() - interval '90 days'),
    'novos_30d', (SELECT count(*) FROM public.clientes WHERE tenant_id = _tenant AND created_at > now() - interval '30 days'),
    'por_segmento', (SELECT coalesce(jsonb_agg(jsonb_build_object('segmento', s, 'clientes', n, 'receita', r, 'ticket', t) ORDER BY r DESC), '[]') FROM (
        SELECT coalesce(nullif(segmento,''),'Sem segmento') s, count(*) n, coalesce(sum(total_compras),0)::bigint r, coalesce(avg(nullif(ticket_medio,0)),0)::bigint t
        FROM public.clientes WHERE tenant_id = _tenant GROUP BY 1) a),
    'em_risco', (SELECT coalesce(jsonb_agg(x), '[]') FROM (
        SELECT id, nome, whatsapp, total_compras, (hoje - (ultima_compra AT TIME ZONE 'America/Sao_Paulo')::date) AS dias_sem_comprar, probabilidade_recompra
        FROM public.clientes WHERE tenant_id = _tenant AND ultima_compra IS NOT NULL AND ultima_compra < now() - interval '45 days' AND ultima_compra > now() - interval '180 days'
        ORDER BY total_compras DESC NULLS LAST LIMIT 15) x),
    'whatsapp_sem_cadastro', (SELECT count(*) FROM public.clientes WHERE tenant_id = _tenant AND coalesce(whatsapp,'') = '')
  );
END $$;

CREATE OR REPLACE FUNCTION public.bi_estoque(_tenant uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_hist int;
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  SELECT coalesce((now()::date - min(created_at)::date), 0) INTO v_hist FROM public.vendas WHERE tenant_id = _tenant AND status = 'finalizada';
  RETURN jsonb_build_object(
    'dias_historico', v_hist,
    'capital_estoque', (SELECT coalesce(sum(pv.estoque * p.preco_custo),0) FROM public.produto_variantes pv JOIN public.produtos p ON p.id = pv.produto_id WHERE pv.tenant_id = _tenant AND pv.ativo AND pv.estoque > 0),
    'parado', (SELECT coalesce(jsonb_agg(x ORDER BY (x->>'valor_custo')::bigint DESC), '[]') FROM (
        SELECT jsonb_build_object('produto_id', p.id, 'nome', p.nome, 'unidades', sum(pv.estoque), 'valor_custo', sum(pv.estoque * p.preco_custo)::bigint,
               'dias_sem_venda', (now()::date - coalesce((SELECT max(i.created_at)::date FROM public.itens_venda i WHERE i.produto_id = p.id), p.created_at::date))) x
        FROM public.produtos p JOIN public.produto_variantes pv ON pv.produto_id = p.id AND pv.ativo AND pv.estoque > 0
        WHERE p.tenant_id = _tenant AND p.ativo AND NOT EXISTS (SELECT 1 FROM public.itens_venda i WHERE i.produto_id = p.id AND i.created_at > now() - interval '90 days')
        GROUP BY p.id LIMIT 15) a),
    'cobertura', (SELECT coalesce(jsonb_agg(x ORDER BY (x->>'dias_cobertura')::numeric), '[]') FROM (
        SELECT jsonb_build_object('variante_id', pv.id, 'produto', p.nome, 'tamanho', pv.tamanho, 'cor', pv.cor, 'estoque', pv.estoque, 'vendido_30d', s.q,
               'ritmo_dia', round(s.q / 30.0, 2), 'dias_cobertura', round(pv.estoque / (s.q / 30.0), 0)) x
        FROM public.produto_variantes pv JOIN public.produtos p ON p.id = pv.produto_id
        JOIN (SELECT variante_id, sum(quantidade)::numeric q FROM public.itens_venda WHERE tenant_id = _tenant AND created_at > now() - interval '30 days' GROUP BY 1) s ON s.variante_id = pv.id
        WHERE pv.tenant_id = _tenant AND pv.ativo AND pv.estoque / (s.q / 30.0) <= 21 ORDER BY pv.estoque / (s.q / 30.0) LIMIT 15) b),
    'previsao_demanda', (SELECT coalesce(jsonb_agg(x ORDER BY (x->>'previsao_4_semanas')::numeric DESC), '[]') FROM (
        SELECT jsonb_build_object('produto_id', p.id, 'nome', p.nome, 'media_semanal', round(s.q / 8.0, 1), 'previsao_4_semanas', round(s.q / 8.0 * 4, 0),
               'estoque', coalesce(e.q,0), 'sugestao_compra', greatest(round(s.q / 8.0 * 4, 0) - coalesce(e.q,0), 0)) x
        FROM public.produtos p
        JOIN (SELECT produto_id, sum(quantidade)::numeric q FROM public.itens_venda WHERE tenant_id = _tenant AND created_at > now() - interval '56 days' GROUP BY 1) s ON s.produto_id = p.id
        LEFT JOIN (SELECT produto_id, sum(estoque)::numeric q FROM public.produto_variantes WHERE tenant_id = _tenant AND ativo GROUP BY 1) e ON e.produto_id = p.id
        WHERE p.tenant_id = _tenant AND p.ativo ORDER BY s.q DESC LIMIT 10) c)
  );
END $$;

CREATE OR REPLACE FUNCTION public.bi_fluxo_caixa(_tenant uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date; v_media bigint;
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  SELECT coalesce(sum(total) / 30, 0)::bigint INTO v_media FROM public.vendas WHERE tenant_id = _tenant AND status = 'finalizada' AND created_at > now() - interval '30 days';
  RETURN jsonb_build_object(
    'media_vendas_dia_30d', v_media,
    'dias', (SELECT coalesce(jsonb_agg(jsonb_build_object('dia', d, 'entradas', e, 'saidas', s, 'saldo_acumulado', sum(e - s) OVER (ORDER BY d)) ORDER BY d), '[]') FROM (
      SELECT g.d::date d,
        coalesce((SELECT sum(valor) FROM public.crediario_parcelas cp WHERE cp.tenant_id = _tenant AND cp.status IN ('pendente','enviado','vencido') AND (cp.data_vencimento = g.d::date OR (g.d::date = hoje AND cp.data_vencimento < hoje))),0)
         + coalesce((SELECT sum(valor) FROM public.lancamentos_financeiros l WHERE l.tenant_id = _tenant AND l.tipo = 'receita' AND l.status = 'pendente' AND (l.data_vencimento = g.d::date OR (g.d::date = hoje AND l.data_vencimento < hoje))),0) AS e,
        coalesce((SELECT sum(valor) FROM public.lancamentos_financeiros l WHERE l.tenant_id = _tenant AND l.tipo = 'despesa' AND l.status = 'pendente' AND (l.data_vencimento = g.d::date OR (g.d::date = hoje AND l.data_vencimento < hoje))),0) AS s
      FROM generate_series(hoje, hoje + 29, interval '1 day') g(d)) t)
  );
END $$;

-- ===== Relatórios por WhatsApp =====
CREATE OR REPLACE FUNCTION public.fn_enfileirar_relatorios(_tipo text) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t record; p jsonb; v_msg text; n int := 0; hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date; rk record; v_top text; v_de date; v_fat bigint; v_q int; v_tk bigint; v_novos int;
BEGIN
  FOR t IN SELECT id, store_name, whatsapp_phone FROM public.tenants
           WHERE deleted_at IS NULL AND coalesce(whatsapp_phone,'') <> '' AND (settings->'relatorio_whatsapp'->>_tipo) = 'true' LOOP
    CONTINUE WHEN NOT public.fn_tenant_tem_whatsapp(t.id);
    p := public.fn_painel_hoje_core(t.id);
    v_de := CASE WHEN _tipo = 'semanal' THEN hoje - 7 ELSE hoje END;
    SELECT * INTO rk FROM public.ranking_vendedoras_core(t.id, v_de, hoje) LIMIT 1;
    v_top := CASE WHEN rk.vendedor_id IS NOT NULL THEN rk.nome || ' (' || public.fn_brl(rk.faturamento) || ')' ELSE 'sem vendas' END;
    IF _tipo = 'diario' THEN
      v_msg := '📊 ' || t.store_name || E' — resumo de hoje\n' ||
        'Vendas: ' || (p->'vendas_hoje'->>'qtd') || ' • ' || public.fn_brl((p->'vendas_hoje'->>'faturamento')::bigint) || ' • ticket ' || public.fn_brl((p->'vendas_hoje'->>'ticket')::bigint) || E'\n' ||
        CASE WHEN (p->'meta'->>'dia')::bigint > 0 THEN 'Meta do dia: ' || public.fn_brl((p->'meta'->>'dia')::bigint) || ' (' || coalesce(p->'meta'->>'pct_dia','0') || E'%)\n' ELSE '' END ||
        'Destaque: ' || v_top || E'\n' ||
        'A receber (crediário): ' || public.fn_brl((p->'contas'->'receber_hoje'->>'valor')::bigint) || ' • A pagar até amanhã: ' || public.fn_brl((p->'contas'->'pagar'->>'valor')::bigint) || E'\n' ||
        'Peças em ruptura: ' || (p->'estoque'->>'ruptura') || ' • Reservas expirando: ' || (p->'reservas'->>'expirando_24h') || ' • Lista de espera: ' || (p->>'lista_espera');
    ELSE
      SELECT coalesce(sum(total),0), count(*) INTO v_fat, v_q FROM public.vendas WHERE tenant_id = t.id AND status = 'finalizada' AND (created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN v_de AND hoje;
      v_tk := CASE WHEN v_q > 0 THEN v_fat / v_q ELSE 0 END;
      SELECT count(*) INTO v_novos FROM public.clientes WHERE tenant_id = t.id AND created_at > now() - interval '7 days';
      v_msg := '📈 ' || t.store_name || E' — resumo da semana\n' ||
        'Faturamento: ' || public.fn_brl(v_fat) || ' em ' || v_q || ' vendas • ticket ' || public.fn_brl(v_tk) || E'\n' ||
        'Destaque da semana: ' || v_top || E'\nNovos clientes: ' || v_novos || E'\n' ||
        'Capital parado em estoque (90 dias sem venda): ' || public.fn_brl((p->'estoque'->>'capital_parado')::bigint) || E'\n' ||
        'Clientes valiosos sem comprar há 45+ dias: ' || jsonb_array_length(p->'clientes'->'inativos_valiosos');
    END IF;
    IF public.fn_enfileirar_simples(t.id, NULL, t.whatsapp_phone, v_msg, 2) THEN n := n + 1; END IF;
  END LOOP;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.set_relatorio_whatsapp(_tenant uuid, _diario boolean, _semanal boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  UPDATE public.tenants SET settings = jsonb_set(coalesce(settings,'{}'::jsonb), '{relatorio_whatsapp}', jsonb_build_object('diario', _diario, 'semanal', _semanal), true) WHERE id = _tenant;
  RETURN true;
END $$;

REVOKE EXECUTE ON FUNCTION public.fn_painel_hoje_core(uuid), public.fn_enfileirar_relatorios(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_painel_hoje_core(uuid) TO service_role;
REVOKE EXECUTE ON FUNCTION public.painel_hoje(uuid), public.bi_indicadores(uuid,date,date), public.bi_clientes(uuid), public.bi_estoque(uuid), public.bi_fluxo_caixa(uuid), public.set_relatorio_whatsapp(uuid,boolean,boolean) FROM PUBLIC, anon;

SELECT cron.schedule('auto-relatorio-diario', '30 22 * * *', $$SELECT public.fn_enfileirar_relatorios('diario')$$);
SELECT cron.schedule('auto-relatorio-semanal', '0 11 * * 1', $$SELECT public.fn_enfileirar_relatorios('semanal')$$);
