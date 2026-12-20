-- Consumo da Lu: série diária + preferências (avisar em 80%, pausar no limite).
CREATE TABLE IF NOT EXISTS public.loja_consumo_ia_dia (
  loja_id uuid NOT NULL REFERENCES public.lojas(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  dia date NOT NULL,
  mensagens integer NOT NULL DEFAULT 0,
  custo_brl numeric NOT NULL DEFAULT 0,
  PRIMARY KEY (loja_id, dia)
);
ALTER TABLE public.loja_consumo_ia_dia ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS consumo_dia_select ON public.loja_consumo_ia_dia;
CREATE POLICY consumo_dia_select ON public.loja_consumo_ia_dia FOR SELECT TO authenticated USING (tenant_id = public.my_tenant_id());

CREATE OR REPLACE FUNCTION public.fn_lu_cfg(_tenant uuid, _k text, _def boolean) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT (settings->'lu'->>_k)::boolean FROM public.tenants WHERE id = _tenant), _def)
$$;

CREATE OR REPLACE FUNCTION public.set_lu_config(_tenant uuid, _aviso80 boolean, _pausar boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  UPDATE public.tenants SET settings = jsonb_set(coalesce(settings,'{}'::jsonb), '{lu}', jsonb_build_object('aviso_80', coalesce(_aviso80,true), 'pausar_no_limite', coalesce(_pausar,true)), true) WHERE id = _tenant;
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.fn_lu_cfg(uuid,text,boolean), public.set_lu_config(uuid,boolean,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_lu_config(uuid,boolean,boolean) TO authenticated;

DO $$
DECLARE d text; n text;
BEGIN
  SELECT pg_get_functiondef('public.registrar_consumo_ia(uuid,integer,integer,numeric)'::regprocedure) INTO d;
  IF position('loja_consumo_ia_dia' in d) = 0 THEN
    n := replace(d, '_row := public.get_or_create_cota_ia(_loja_id);',
      '_row := public.get_or_create_cota_ia(_loja_id);' || E'\n  INSERT INTO public.loja_consumo_ia_dia(loja_id, tenant_id, dia, mensagens, custo_brl) VALUES (_loja_id, _tenant, (now() AT TIME ZONE ''America/Sao_Paulo'')::date, 1, _custo_brl) ON CONFLICT (loja_id, dia) DO UPDATE SET mensagens = public.loja_consumo_ia_dia.mensagens + 1, custo_brl = public.loja_consumo_ia_dia.custo_brl + EXCLUDED.custo_brl;');
    IF n = d THEN RAISE EXCEPTION 'patch 1 nao aplicou'; END IF;
    d := n;
    n := replace(d, 'IF (_pct_msgs >= 1 OR _pct_custo >= 1) AND _row.status != ''bloqueada'' THEN', 'IF (_pct_msgs >= 1 OR _pct_custo >= 1) AND _row.status != ''bloqueada'' AND public.fn_lu_cfg(_tenant, ''pausar_no_limite'', true) THEN');
    IF n = d THEN RAISE EXCEPTION 'patch 2 nao aplicou'; END IF;
    d := n;
    n := replace(d, '(_pct_msgs >= 0.80 OR _pct_custo >= 0.80) AND NOT _row.alerta_80_enviado THEN', '(_pct_msgs >= 0.80 OR _pct_custo >= 0.80) AND NOT _row.alerta_80_enviado AND public.fn_lu_cfg(_tenant, ''aviso_80'', true) THEN');
    IF n = d THEN RAISE EXCEPTION 'patch 3 nao aplicou'; END IF;
    EXECUTE n;
  END IF;
END $$;
