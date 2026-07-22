
CREATE OR REPLACE FUNCTION public.get_backup_tables_ordered()
RETURNS text[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_excluded text[] := ARRAY[
    'backup_logs','email_logs','email_send_log','email_send_state','email_unsubscribe_tokens',
    'suppressed_emails','app_errors','audit_logs','admin_audit_log','admin_broadcast_log',
    'admin_followups','admin_impersonation_log','admin_nudge_log','admin_notas','admin_tenant_tags',
    'login_failures','security_events','system_health_logs','whatsapp_envio_logs','zapi_logs',
    'public_rate_limits','stripe_events','payment_events','migration_jobs','migration_rows',
    'lubot_mensagens','lubot_mensagens_recebidas','contador_access_logs','csat_tokens'
  ];
  v_candidate text[];
  v_ordered   text[] := ARRAY[]::text[];
  v_remaining text[];
  v_t         text;
  v_progressed boolean;
  v_deps      text[];
BEGIN
  -- Candidatas: tabelas base em public que tenham coluna tenant_id, mais 'tenants'.
  SELECT COALESCE(array_agg(t.table_name ORDER BY t.table_name), ARRAY[]::text[])
    INTO v_candidate
  FROM information_schema.tables t
  WHERE t.table_schema = 'public'
    AND t.table_type   = 'BASE TABLE'
    AND t.table_name <> ALL(v_excluded)
    AND t.table_name NOT LIKE '\_deprecated\_%' ESCAPE '\'
    AND (
      t.table_name = 'tenants'
      OR EXISTS (
        SELECT 1 FROM information_schema.columns c
         WHERE c.table_schema = 'public'
           AND c.table_name  = t.table_name
           AND c.column_name = 'tenant_id'
      )
    );

  v_remaining := v_candidate;

  -- Topological sort: pais (FKs já resolvidas) primeiro.
  LOOP
    v_progressed := false;
    FOREACH v_t IN ARRAY v_remaining LOOP
      SELECT COALESCE(array_agg(DISTINCT ccu.table_name), ARRAY[]::text[])
        INTO v_deps
      FROM information_schema.table_constraints tc
      JOIN information_schema.constraint_column_usage ccu
        ON ccu.constraint_name   = tc.constraint_name
       AND ccu.constraint_schema = tc.constraint_schema
      WHERE tc.constraint_type   = 'FOREIGN KEY'
        AND tc.table_schema      = 'public'
        AND tc.table_name        = v_t
        AND ccu.table_schema     = 'public'
        AND ccu.table_name      <> v_t
        AND ccu.table_name       = ANY(v_candidate);

      IF v_deps <@ v_ordered THEN
        v_ordered   := v_ordered || v_t;
        v_progressed := true;
      END IF;
    END LOOP;

    v_remaining := ARRAY(
      SELECT x FROM unnest(v_candidate) x
       WHERE x <> ALL(v_ordered)
    );

    EXIT WHEN v_remaining IS NULL OR array_length(v_remaining, 1) IS NULL;

    -- Ciclo de FKs: anexa restantes em ordem estável para evitar loop infinito.
    IF NOT v_progressed THEN
      v_ordered := v_ordered || ARRAY(SELECT x FROM unnest(v_remaining) x ORDER BY x);
      EXIT;
    END IF;
  END LOOP;

  RETURN v_ordered;
END;
$$;

REVOKE ALL ON FUNCTION public.get_backup_tables_ordered() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_backup_tables_ordered() TO service_role;
