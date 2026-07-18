-- Sprint 1 P1-1: revoke anon EXECUTE on internal SECURITY DEFINER functions.
-- Keep anon on: get_csat_by_token, get_nps_by_token, responder_csat, responder_nps, check_rate_limit
-- (these back public survey links and rate limiting on public forms).

REVOKE EXECUTE ON FUNCTION public.flip_parcelas_vencidas() FROM anon;
REVOKE EXECUTE ON FUNCTION public.converter_malinha_em_venda(uuid, text, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.criar_malinha(jsonb) FROM anon;
REVOKE EXECUTE ON FUNCTION public.reverter_cupom_venda(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.salvar_produto(jsonb) FROM anon;
REVOKE EXECUTE ON FUNCTION public.active_impersonation_tenant() FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_impersonating() FROM anon;
REVOKE EXECUTE ON FUNCTION public.block_writes_during_impersonation() FROM anon;
REVOKE EXECUTE ON FUNCTION public.start_impersonation(uuid, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.end_impersonation(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.fn_reset_contador_notas() FROM anon;
REVOKE EXECUTE ON FUNCTION public.fn_incrementar_contador_notas() FROM anon;