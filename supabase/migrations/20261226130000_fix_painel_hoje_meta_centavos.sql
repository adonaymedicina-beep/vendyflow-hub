-- Painel Hoje: metas.valor_meta está em REAIS e o painel trabalha em CENTAVOS.
-- Antes a "Meta do dia" saía 100x menor (ex.: R$ 26,67 em vez de R$ 2.667).
do $$
declare d text; d2 text;
begin
  d := pg_get_functiondef('public.fn_painel_hoje_core'::regproc);
  d2 := replace(d, 'SELECT coalesce(sum(valor_meta),0)::bigint INTO v_meta_mes', 'SELECT (coalesce(sum(valor_meta),0) * 100)::bigint INTO v_meta_mes');
  if d2 <> d then
    execute d2;
  end if;
end $$;
