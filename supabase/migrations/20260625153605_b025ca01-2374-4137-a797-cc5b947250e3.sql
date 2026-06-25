ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = public;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = public;
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = public;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = public;
ALTER FUNCTION public.safe_unschedule(text) SET search_path = public;
ALTER FUNCTION public.job_limpeza_lgpd() SET search_path = public;

DROP POLICY IF EXISTS "System can insert access logs" ON public.portal_contador_acessos;
CREATE POLICY "Service inserts access logs"
  ON public.portal_contador_acessos
  FOR INSERT
  TO service_role
  WITH CHECK (true);

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.proname,
           pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef = true
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%I(%s) FROM PUBLIC, anon, authenticated', r.proname, r.args);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%I(%s) TO service_role', r.proname, r.args);
  END LOOP;
END $$;

DO $$
DECLARE
  fn text;
  fns text[] := ARRAY[
    'assert_tenant_member(uuid)',
    'bater_ponto(uuid,uuid,uuid)',
    'calcular_rfv_cliente(uuid)',
    'cancelar_assinatura(uuid,uuid,text,text)',
    'cancelar_venda_completo(uuid)',
    'check_feature(uuid,text)',
    'check_rate_limit(text,integer,integer)',
    'create_tenant_for_signup(text,text,text,text[],jsonb,text)',
    'disparar_campanha(uuid,text,text)',
    'finalizar_inventario(uuid)',
    'finalizar_venda(jsonb)',
    'fn_require_feature(uuid,text)',
    'gerar_folha_pagamento(uuid,integer,integer)',
    'get_active_tenant_count()',
    'get_admin_dashboard_metrics()',
    'get_dre_consolidado(uuid,date,date)',
    'get_feature_limit(uuid,text)',
    'get_or_create_cota_ia(uuid)',
    'get_vendas_consolidadas(uuid,date,date)',
    'is_contador()',
    'is_platform_admin()',
    'is_superadmin()',
    'log_audit_action(uuid,text,text,text,jsonb)',
    'my_role()',
    'my_tenant_id()',
    'recalc_metas_tenant(uuid)',
    'recalc_rfv_tenant(uuid)',
    'registrar_consumo_ia(uuid,integer,integer,numeric)',
    'resgatar_beneficio(uuid,uuid,text,integer)',
    'transferir_estoque(uuid,uuid,uuid,uuid,integer,uuid)'
  ];
BEGIN
  FOREACH fn IN ARRAY fns LOOP
    BEGIN
      EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', fn);
    EXCEPTION WHEN undefined_function THEN
      RAISE NOTICE 'skip %', fn;
    END;
  END LOOP;
END $$;

GRANT EXECUTE ON FUNCTION public.csat_marcar_respondido() TO anon;