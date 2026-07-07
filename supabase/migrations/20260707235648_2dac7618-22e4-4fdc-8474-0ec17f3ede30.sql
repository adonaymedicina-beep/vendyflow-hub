
-- =========================================================
-- FASE 1a — Blindagem de funções SECURITY DEFINER
-- =========================================================

-- 1) admin_get_tenant_owners: só service_role deve poder chamar
REVOKE EXECUTE ON FUNCTION public.admin_get_tenant_owners(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_tenant_owners(uuid[]) TO service_role;

-- 2) Funções internas SECURITY DEFINER — remover do anon/authenticated
REVOKE EXECUTE ON FUNCTION public.atualizar_segmento_cliente(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.atualizar_segmento_cliente(uuid) TO service_role;

REVOKE EXECUTE ON FUNCTION public.fn_atualizar_total_segmento() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_atualizar_total_segmento() TO service_role;

REVOKE EXECUTE ON FUNCTION public.expire_overdue_trials() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_overdue_trials() TO service_role;

REVOKE EXECUTE ON FUNCTION public.email_queue_dispatch() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.email_queue_dispatch() TO service_role;

REVOKE EXECUTE ON FUNCTION public.email_queue_wake() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.email_queue_wake() TO service_role;

-- =========================================================
-- FASE 1a — search_path fixo (mutable search_path warnings)
-- =========================================================

-- SECURITY DEFINER auxiliares de fila de e-mail
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = public, pg_temp;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = public, pg_temp;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = public, pg_temp;

-- Ajustar search_path das funções wake/dispatch de email para não ficar vazio
ALTER FUNCTION public.email_queue_dispatch() SET search_path = public, pg_temp;
ALTER FUNCTION public.email_queue_wake() SET search_path = public, pg_temp;

-- Triggers/helpers não-SECDEF
ALTER FUNCTION public.auto_fill_produto_ean() SET search_path = public, pg_temp;
ALTER FUNCTION public.fn_only_digits(text) SET search_path = public, pg_temp;
ALTER FUNCTION public.fn_set_ponto_senha_inicial() SET search_path = public, pg_temp;
ALTER FUNCTION public.generate_internal_ean13() SET search_path = public, pg_temp;
ALTER FUNCTION public.lu_touch_updated_at() SET search_path = public, pg_temp;
