
-- RPC agregada para o cron de "Estoque Inteligente".
-- Substitui o loop N+1 por um único INSERT ... SELECT ... ON CONFLICT.
--
-- Regras (com quantidade real, vendas não canceladas, janela 30 dias):
--   parado       — qtd30 = 0 e estoque > 0             → liquidar
--   critico      — qtd30 > 0 e estoque <= qtd30/4      → repor_urgente
--   oportunidade — qtd30 >= 10 e estoque > qtd30*2     → promover
--   lento        — qtd30 > 0 e estoque/qtd30 > 6       → liquidar (>6 meses de giro)
--   normal       — demais casos                        → manter
--
-- Fontes:
--   itens_venda.quantidade (SUM) — quantidade real, não contagem de linhas.
--   vendas.status <> 'cancelada' — descarta canceladas.
--   produto_variantes.estoque    — coluna canônica (não existe estoque_atual).
CREATE OR REPLACE FUNCTION public.recalc_estoque_classificacao()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _affected integer;
BEGIN
  WITH tenants_ativos AS (
    SELECT id FROM public.tenants WHERE status IN ('trial', 'active')
  ),
  vendas30 AS (
    SELECT iv.tenant_id, iv.produto_id,
           SUM(iv.quantidade)::int AS qtd,
           MAX(iv.created_at)      AS ultima_venda
      FROM public.itens_venda iv
      JOIN public.vendas v ON v.id = iv.venda_id
     WHERE v.status <> 'cancelada'
       AND iv.created_at >= now() - interval '30 days'
     GROUP BY iv.tenant_id, iv.produto_id
  ),
  estoque AS (
    SELECT tenant_id, produto_id, SUM(COALESCE(estoque, 0))::int AS atual
      FROM public.produto_variantes
     WHERE COALESCE(ativo, true) = true
     GROUP BY tenant_id, produto_id
  ),
  base AS (
    SELECT
      p.tenant_id,
      p.id                                   AS produto_id,
      COALESCE(e.atual, 0)                   AS estoque_atual,
      COALESCE(v.qtd, 0)                     AS vendas_30d,
      v.ultima_venda                         AS ultima_venda
    FROM public.produtos p
    JOIN tenants_ativos t ON t.id = p.tenant_id
    LEFT JOIN estoque  e ON e.tenant_id = p.tenant_id AND e.produto_id = p.id
    LEFT JOIN vendas30 v ON v.tenant_id = p.tenant_id AND v.produto_id = p.id
    WHERE COALESCE(p.ativo, true) = true
  ),
  classificado AS (
    SELECT
      tenant_id, produto_id, estoque_atual, vendas_30d, ultima_venda,
      CASE
        WHEN vendas_30d = 0 AND estoque_atual > 0                    THEN 'parado'
        WHEN vendas_30d > 0 AND estoque_atual <= (vendas_30d / 4)    THEN 'critico'
        WHEN vendas_30d >= 10 AND estoque_atual > (vendas_30d * 2)   THEN 'oportunidade'
        WHEN vendas_30d > 0 AND estoque_atual::numeric / vendas_30d > 6 THEN 'lento'
        ELSE 'normal'
      END AS classificacao,
      CASE
        WHEN vendas_30d = 0 AND estoque_atual > 0                    THEN 'liquidar'
        WHEN vendas_30d > 0 AND estoque_atual <= (vendas_30d / 4)    THEN 'repor_urgente'
        WHEN vendas_30d >= 10 AND estoque_atual > (vendas_30d * 2)   THEN 'promover'
        WHEN vendas_30d > 0 AND estoque_atual::numeric / vendas_30d > 6 THEN 'liquidar'
        ELSE 'manter'
      END AS recomendacao,
      CASE
        WHEN vendas_30d = 0 AND estoque_atual > 0
          THEN 'Sem vendas há 30 dias'
        WHEN vendas_30d > 0 AND estoque_atual <= (vendas_30d / 4)
          THEN 'Estoque baixo (' || estoque_atual || ') vs ' || vendas_30d || ' unid. em 30d'
        WHEN vendas_30d >= 10 AND estoque_atual > (vendas_30d * 2)
          THEN 'Alta demanda (' || vendas_30d || ' unid./mês) e estoque saudável'
        WHEN vendas_30d > 0 AND estoque_atual::numeric / vendas_30d > 6
          THEN 'Giro lento: ' || round(estoque_atual::numeric / vendas_30d, 1) || ' meses de estoque'
        ELSE ''
      END AS justificativa,
      CASE
        WHEN vendas_30d > 0
          THEN round((estoque_atual::numeric / vendas_30d) * 30)::int
        ELSE 999
      END AS giro_dias
    FROM base
  ),
  upsert AS (
    INSERT INTO public.estoque_classificacao (
      tenant_id, produto_id, classificacao, recomendacao, justificativa,
      giro_dias, estoque_atual, vendas_30d, ultima_venda, calculado_em, updated_at
    )
    SELECT
      tenant_id, produto_id, classificacao, recomendacao, justificativa,
      giro_dias, estoque_atual, vendas_30d, ultima_venda, now(), now()
    FROM classificado
    ON CONFLICT (tenant_id, produto_id) DO UPDATE SET
      classificacao = EXCLUDED.classificacao,
      recomendacao  = EXCLUDED.recomendacao,
      justificativa = EXCLUDED.justificativa,
      giro_dias     = EXCLUDED.giro_dias,
      estoque_atual = EXCLUDED.estoque_atual,
      vendas_30d    = EXCLUDED.vendas_30d,
      ultima_venda  = EXCLUDED.ultima_venda,
      calculado_em  = now(),
      updated_at    = now()
    RETURNING 1
  )
  SELECT count(*)::int INTO _affected FROM upsert;

  RETURN _affected;
END;
$$;

-- Não é exposta ao Data API público. Somente service_role deve chamar.
REVOKE EXECUTE ON FUNCTION public.recalc_estoque_classificacao() FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.recalc_estoque_classificacao() TO service_role;
