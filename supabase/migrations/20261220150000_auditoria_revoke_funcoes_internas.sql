-- Funções internas (cron/trigger/admin) não devem ser chamáveis pela API pública.
-- Rollback: GRANT EXECUTE ON FUNCTION ... TO authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_bootstrap_tenant_defaults(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.recalc_rfv_tenant(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.flip_parcelas_vencidas() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_active_tenant_count() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trg_itens_venda_bloqueia_reservadas() FROM PUBLIC, anon, authenticated;
