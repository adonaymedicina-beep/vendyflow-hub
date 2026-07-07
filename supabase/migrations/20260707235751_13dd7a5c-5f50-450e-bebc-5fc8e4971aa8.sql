
-- Triggers — remover EXECUTE de anon e authenticated (triggers não dependem disso)
REVOKE EXECUTE ON FUNCTION public.csat_marcar_respondido() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_incrementar_notas_emitidas() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_metas_no_overlap() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trigger_atualizar_segmento_cliente() FROM PUBLIC, anon, authenticated;

-- Fixar search_path desses triggers também
ALTER FUNCTION public.csat_marcar_respondido() SET search_path = public, pg_temp;
ALTER FUNCTION public.fn_incrementar_notas_emitidas() SET search_path = public, pg_temp;
ALTER FUNCTION public.fn_metas_no_overlap() SET search_path = public, pg_temp;
ALTER FUNCTION public.trigger_atualizar_segmento_cliente() SET search_path = public, pg_temp;

-- Funções de negócio — remover apenas anon; manter authenticated
REVOKE EXECUTE ON FUNCTION public.fn_registrar_entrada_compra(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.listar_clientes_segmento(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.preview_segmento(uuid, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.reabrir_caixa(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.resolve_tenant_plan(uuid) FROM PUBLIC, anon;
