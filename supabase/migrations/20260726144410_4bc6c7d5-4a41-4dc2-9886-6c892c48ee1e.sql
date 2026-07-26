-- ============================================================
-- Plano Básico (R$49,90/mês) — entitlements e enforcement
-- ============================================================

-- 1) CHECK constraints aceitam 'basico'
ALTER TABLE public.tenants
  DROP CONSTRAINT IF EXISTS tenants_plan_check;
ALTER TABLE public.tenants
  ADD CONSTRAINT tenants_plan_check
  CHECK (plan = ANY (ARRAY['trial','basico','starter','profissional','empresarial']));

ALTER TABLE public.feature_flags
  DROP CONSTRAINT IF EXISTS feature_flags_plan_check;
ALTER TABLE public.feature_flags
  ADD CONSTRAINT feature_flags_plan_check
  CHECK (plan = ANY (ARRAY['trial','basico','starter','profissional','empresarial']));

ALTER TABLE public.plan_prices
  DROP CONSTRAINT IF EXISTS plan_prices_plan_check;
ALTER TABLE public.plan_prices
  ADD CONSTRAINT plan_prices_plan_check
  CHECK (plan = ANY (ARRAY['basico','starter','profissional','empresarial']));

-- 2) Popular feature_flags para plan='basico'
--    (idempotente via ON CONFLICT)
INSERT INTO public.feature_flags (plan, feature, enabled, limit_value) VALUES
  ('basico', 'pdv',                 true,  NULL),
  ('basico', 'caixa',               true,  NULL),
  ('basico', 'historico_vendas',    true,  NULL),
  ('basico', 'estoque',             true,  NULL),
  ('basico', 'crm_basico',          true,  NULL),
  ('basico', 'financeiro',          true,  NULL),
  ('basico', 'produtos_limit',      true,  200),
  ('basico', 'usuarios_limit',      true,  1),
  -- Explicitamente bloqueado (enabled=false) — fonte de verdade para UI + backend
  ('basico', 'fiscal',              false, NULL),
  ('basico', 'nfce',                false, NULL),
  ('basico', 'central_ia',          false, NULL),
  ('basico', 'ia_chat',             false, NULL),
  ('basico', 'lubot_vendas_wpp',    false, NULL),
  ('basico', 'rh',                  false, NULL),
  ('basico', 'crm_completo',        false, NULL),
  ('basico', 'campanhas',           false, NULL),
  ('basico', 'automacoes_crm',      false, NULL),
  ('basico', 'fidelidade',          false, NULL),
  ('basico', 'malinha',             false, NULL),
  ('basico', 'dre',                 false, NULL),
  ('basico', 'crediario',           false, NULL),
  ('basico', 'inventario',          false, NULL),
  ('basico', 'transferencia_lojas', false, NULL),
  ('basico', 'multi_loja',          false, NULL),
  ('basico', 'api_access',          false, NULL),
  ('basico', 'webhooks',            false, NULL),
  ('basico', 'zapi_propria',        false, NULL),
  ('basico', 'suporte',             false, NULL)
ON CONFLICT (plan, feature) DO UPDATE
  SET enabled = EXCLUDED.enabled,
      limit_value = EXCLUDED.limit_value;

-- Garantir que planos Starter+ tenham fiscal/rh/dre/etc. LIBERADOS
INSERT INTO public.feature_flags (plan, feature, enabled, limit_value) VALUES
  ('starter',      'fiscal',              true, NULL),
  ('starter',      'nfce',                true, NULL),
  ('starter',      'historico_vendas',    true, NULL),
  ('starter',      'caixa',               true, NULL),
  ('starter',      'suporte',             true, NULL),
  ('starter',      'rh',                  true, NULL),
  ('starter',      'dre',                 true, NULL),
  ('starter',      'crediario',           true, NULL),
  ('starter',      'inventario',          true, NULL),
  ('starter',      'transferencia_lojas', true, NULL),
  ('profissional', 'fiscal',              true, NULL),
  ('profissional', 'nfce',                true, NULL),
  ('profissional', 'historico_vendas',    true, NULL),
  ('profissional', 'caixa',               true, NULL),
  ('profissional', 'suporte',             true, NULL),
  ('profissional', 'rh',                  true, NULL),
  ('profissional', 'dre',                 true, NULL),
  ('profissional', 'crediario',           true, NULL),
  ('profissional', 'inventario',          true, NULL),
  ('profissional', 'transferencia_lojas', true, NULL),
  ('profissional', 'automacoes_crm',      true, NULL),
  ('empresarial',  'fiscal',              true, NULL),
  ('empresarial',  'nfce',                true, NULL),
  ('empresarial',  'historico_vendas',    true, NULL),
  ('empresarial',  'caixa',               true, NULL),
  ('empresarial',  'suporte',             true, NULL),
  ('empresarial',  'rh',                  true, NULL),
  ('empresarial',  'dre',                 true, NULL),
  ('empresarial',  'crediario',           true, NULL),
  ('empresarial',  'inventario',          true, NULL),
  ('empresarial',  'transferencia_lojas', true, NULL),
  ('empresarial',  'automacoes_crm',      true, NULL)
ON CONFLICT (plan, feature) DO UPDATE
  SET enabled = EXCLUDED.enabled;

-- 3) plan_prices para o novo plano
INSERT INTO public.plan_prices (plan, billing_cycle, price_cents, provider, external_plan_id, ativo, valor_por_nota_excedente_cents) VALUES
  ('basico', 'monthly', 4990,  'stripe', 'basico_mensal', true, 0),
  ('basico', 'annual',  47904, 'stripe', 'basico_anual',  true, 0)
ON CONFLICT DO NOTHING;

-- 4) resolve_tenant_plan reconhece 'basico'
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
        WHEN 'emp' THEN 4
        WHEN 'empresarial' THEN 4
        WHEN 'pro' THEN 3
        WHEN 'profissional' THEN 3
        WHEN 'start' THEN 2
        WHEN 'starter' THEN 2
        WHEN 'basico' THEN 1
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
              WHEN 'basico' THEN 'basico'
              ELSE lower(plan)
            END
     FROM sub),
    (SELECT plan FROM public.tenants WHERE id = _tenant_id)
  ) INTO v_result;

  RETURN v_result;
END;
$function$;

-- 5) Helper de enforcement server-side
CREATE OR REPLACE FUNCTION public.require_plan_feature(_tenant_id uuid, _feature text)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.check_feature(_tenant_id, _feature) THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = format('plan_required:%s', _feature),
      HINT    = 'upgrade';
  END IF;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.require_plan_feature(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.require_plan_feature(uuid, text) TO authenticated, service_role;

-- 6) Guard em RPCs sensíveis (adiciona check no início, preservando lógica atual)
-- 6a) bater_ponto → precisa da feature 'rh'
DO $$
DECLARE
  fn_body text;
BEGIN
  SELECT pg_get_functiondef(oid) INTO fn_body
  FROM pg_proc
  WHERE proname = 'bater_ponto' AND pronamespace = 'public'::regnamespace
  LIMIT 1;

  IF fn_body IS NOT NULL AND fn_body NOT LIKE '%require_plan_feature%rh%' THEN
    -- injeta a checagem logo após BEGIN
    fn_body := regexp_replace(
      fn_body,
      E'\\bBEGIN\\b',
      E'BEGIN\n  PERFORM public.require_plan_feature(_tenant_id, ''rh'');',
      ''
    );
    EXECUTE fn_body;
  END IF;
END $$;

-- ============================================================
-- 7) RLS gates: bloqueia INSERT/UPDATE nas tabelas de features
--    fechadas para o plano do tenant (defesa em profundidade)
-- ============================================================
DO $$
DECLARE
  rec RECORD;
  gates TEXT[][] := ARRAY[
    ['notas_fiscais',            'fiscal'],
    ['folhas_pagamento',         'rh'],
    ['funcionarios',             'rh'],
    ['funcionario_documentos',   'rh'],
    ['funcionario_ferias',       'rh'],
    ['funcionario_advertencias', 'rh'],
    ['registros_ponto',          'rh'],
    ['itens_folha_pagamento',    'rh'],
    ['inventario_contagens',     'inventario'],
    ['inventario_contagem_itens','inventario'],
    ['transferencias_estoque',   'transferencia_lojas'],
    ['fidelidade_movimentos',    'fidelidade'],
    ['extrato_fidelidade',       'fidelidade'],
    ['malinhas',                 'malinha'],
    ['malinha_itens',            'malinha'],
    ['campanhas',                'campanhas'],
    ['automacoes_marketing',     'automacoes_crm'],
    ['lubot_conversas',          'lubot_vendas_wpp'],
    ['lubot_mensagens',          'lubot_vendas_wpp']
  ];
  tname TEXT;
  feat  TEXT;
  polname TEXT;
BEGIN
  FOR i IN 1..array_length(gates, 1) LOOP
    tname := gates[i][1];
    feat  := gates[i][2];
    polname := tname || '_plan_gate';

    -- só cria se a tabela existir e tiver coluna tenant_id
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name=tname AND column_name='tenant_id'
    ) THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', polname, tname);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.check_feature(tenant_id, %L)) WITH CHECK (public.check_feature(tenant_id, %L))',
        polname, tname, feat, feat
      );
    END IF;
  END LOOP;
END $$;

-- ============================================================
-- 8) Migrar tenants órfãos com plan='trial' desativado — nada a fazer
-- ============================================================