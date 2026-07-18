-- Remove função órfã finalizar_venda_v2 (se ainda existir) e endurece
-- os privilégios da função canônica finalizar_venda(jsonb).
DROP FUNCTION IF EXISTS public.finalizar_venda_v2(jsonb);

REVOKE ALL ON FUNCTION public.finalizar_venda(jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.finalizar_venda(jsonb) FROM anon;
GRANT EXECUTE ON FUNCTION public.finalizar_venda(jsonb) TO authenticated;