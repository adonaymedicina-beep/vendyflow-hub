-- Ambas confirmadas vazias antes do drop:
--   SELECT count(*) FROM public.parcelas_crediario; -> 0
--   SELECT count(*) FROM public.boletos_crediario;  -> 0
-- Tabela ativa é public.crediario_parcelas.

DROP TABLE IF EXISTS public.parcelas_crediario CASCADE;
DROP TABLE IF EXISTS public.boletos_crediario CASCADE;
