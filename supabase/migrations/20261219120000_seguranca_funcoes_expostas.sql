-- Segurança: funções SECURITY DEFINER não devem ser executáveis por visitantes (anon).
-- Mantidas para anon apenas as de páginas públicas por token (NPS/CSAT) e o rate limit.

-- Funções de trigger: ninguém precisa de EXECUTE direto.
REVOKE EXECUTE ON FUNCTION public.block_writes_during_impersonation() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_incrementar_contador_notas() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_reset_contador_notas() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.snapshot_custo_item_venda() FROM PUBLIC, anon, authenticated;

-- Funções do app (exigem login): remove acesso de visitantes.
REVOKE EXECUTE ON FUNCTION public.active_impersonation_tenant() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.ajustar_estoque_conferencia(uuid, integer, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.end_impersonation(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.fechar_caixa(uuid, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_backup_tables_ordered() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_impersonating() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.processar_devolucao(uuid, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.reverter_cupom_venda(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.start_impersonation(uuid, integer) FROM PUBLIC, anon;

-- Funções futuras do schema public não nascem expostas a visitantes.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon;
