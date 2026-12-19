-- Escala 5x2 automática: o funcionário cadastrado no RH já entra na escala (5 dias de trabalho, 2 de folga).
-- As folgas são escolhidas sozinhas, espalhadas pela semana (sexta e sábado pesam mais).
ALTER TABLE public.funcionarios
  ADD COLUMN IF NOT EXISTS escala_tipo text NOT NULL DEFAULT '5x2' CHECK (escala_tipo IN ('livre','5x2')),
  ADD COLUMN IF NOT EXISTS escala_folgas smallint[];

CREATE TABLE IF NOT EXISTS public.escala_dias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  funcionario_id uuid NOT NULL REFERENCES public.funcionarios(id) ON DELETE CASCADE,
  data date NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('trabalho','folga','ferias')),
  manual boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (funcionario_id, data)
);
CREATE INDEX IF NOT EXISTS idx_escala_dias_tenant_data ON public.escala_dias (tenant_id, data);
ALTER TABLE public.escala_dias ENABLE ROW LEVEL SECURITY;
CREATE POLICY escala_dias_membros ON public.escala_dias FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = (select auth.uid())))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = (select auth.uid())));

CREATE OR REPLACE FUNCTION public.fn_atribuir_folgas_5x2(_tenant uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  f record; n int := 0;
  peso numeric[] := ARRAY[1, 1, 1, 1, 1, 2, 3];
  cnt int[] := ARRAY[0,0,0,0,0,0,0];
  a int; b int; custo numeric; melhor numeric; ma int; mb int;
BEGIN
  FOR f IN SELECT escala_folgas FROM public.funcionarios
           WHERE tenant_id = _tenant AND escala_tipo = '5x2' AND status IN ('ativo','ferias','afastado') AND escala_folgas IS NOT NULL LOOP
    cnt[f.escala_folgas[1] + 1] := cnt[f.escala_folgas[1] + 1] + 1;
    cnt[f.escala_folgas[2] + 1] := cnt[f.escala_folgas[2] + 1] + 1;
  END LOOP;

  FOR f IN SELECT id FROM public.funcionarios
           WHERE tenant_id = _tenant AND escala_tipo = '5x2' AND status IN ('ativo','ferias','afastado') AND escala_folgas IS NULL
           ORDER BY data_admissao NULLS LAST, created_at, id LOOP
    melhor := NULL;
    FOR a IN 0..5 LOOP
      FOR b IN (a + 1)..6 LOOP
        custo := peso[a+1] * ((cnt[a+1] + 1)^2 - cnt[a+1]^2) + peso[b+1] * ((cnt[b+1] + 1)^2 - cnt[b+1]^2);
        IF b = a + 1 OR (a = 0 AND b = 6) THEN custo := custo - 0.1; END IF;
        IF melhor IS NULL OR custo < melhor THEN melhor := custo; ma := a; mb := b; END IF;
      END LOOP;
    END LOOP;
    UPDATE public.funcionarios SET escala_folgas = ARRAY[ma, mb]::smallint[] WHERE id = f.id;
    cnt[ma+1] := cnt[ma+1] + 1; cnt[mb+1] := cnt[mb+1] + 1;
    n := n + 1;
  END LOOP;
  RETURN n;
END $function$
;

CREATE OR REPLACE FUNCTION public.fn_escala_5x2_automatica()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE t record; n int := 0; hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  FOR t IN SELECT DISTINCT tenant_id FROM public.funcionarios WHERE escala_tipo = '5x2' LOOP
    n := n + public.fn_gerar_escala_5x2(t.tenant_id, hoje, hoje + 60, false);
  END LOOP;
  RETURN jsonb_build_object('dias_gerados', n);
END $function$
;

CREATE OR REPLACE FUNCTION public.fn_gerar_escala_5x2(_tenant uuid, _de date, _ate date, _refazer boolean DEFAULT false)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE n int := 0; r int;
BEGIN
  IF _ate < _de OR _ate - _de > 400 THEN RAISE EXCEPTION 'Período inválido'; END IF;
  PERFORM public.fn_atribuir_folgas_5x2(_tenant);
  IF _refazer THEN
    DELETE FROM public.escala_dias d USING public.funcionarios f
     WHERE d.funcionario_id = f.id AND f.tenant_id = _tenant AND f.escala_tipo = '5x2'
       AND d.data BETWEEN _de AND _ate AND NOT d.manual;
  END IF;
  INSERT INTO public.escala_dias (tenant_id, funcionario_id, data, tipo)
  SELECT f.tenant_id, f.id, g.d::date,
         CASE
           WHEN EXISTS (SELECT 1 FROM public.funcionario_ferias fe WHERE fe.funcionario_id = f.id
                         AND fe.status IN ('agendado','em_gozo') AND g.d::date BETWEEN fe.data_inicio_gozo AND fe.data_fim_gozo) THEN 'ferias'
           WHEN extract(dow FROM g.d)::smallint = ANY (f.escala_folgas) THEN 'folga'
           ELSE 'trabalho'
         END
    FROM public.funcionarios f
    CROSS JOIN generate_series(_de, _ate, interval '1 day') g(d)
   WHERE f.tenant_id = _tenant AND f.escala_tipo = '5x2' AND f.status IN ('ativo','ferias','afastado') AND f.escala_folgas IS NOT NULL
     AND (f.data_admissao IS NULL OR g.d::date >= f.data_admissao)
     AND (f.data_demissao IS NULL OR g.d::date <= f.data_demissao)
  ON CONFLICT (funcionario_id, data) DO NOTHING;
  GET DIAGNOSTICS r = ROW_COUNT; n := r;
  RETURN n;
END $function$
;

CREATE OR REPLACE FUNCTION public.gerar_escala_5x2(_tenant uuid, _de date, _ate date, _refazer boolean DEFAULT false)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  RETURN public.fn_gerar_escala_5x2(_tenant, _de, _ate, _refazer);
END $function$
;

CREATE OR REPLACE FUNCTION public.set_escala_funcionario(_tenant uuid, _func uuid, _tipo text, _folgas smallint[] DEFAULT NULL::smallint[])
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  IF _tipo NOT IN ('livre','5x2') THEN RAISE EXCEPTION 'Tipo inválido'; END IF;
  IF _folgas IS NOT NULL AND (array_length(_folgas,1) <> 2 OR _folgas[1] = _folgas[2] OR _folgas[1] NOT BETWEEN 0 AND 6 OR _folgas[2] NOT BETWEEN 0 AND 6) THEN
    RAISE EXCEPTION 'Escolha 2 dias de folga diferentes';
  END IF;
  UPDATE public.funcionarios SET escala_tipo = _tipo, escala_folgas = CASE WHEN _tipo = '5x2' THEN _folgas ELSE NULL END
   WHERE id = _func AND tenant_id = _tenant;
  IF NOT FOUND THEN RAISE EXCEPTION 'Funcionário não encontrado'; END IF;
  DELETE FROM public.escala_dias WHERE funcionario_id = _func AND data >= hoje AND NOT manual;
  IF _tipo = '5x2' THEN PERFORM public.fn_gerar_escala_5x2(_tenant, hoje, hoje + 60, false); END IF;
  RETURN true;
END $function$
;

CREATE OR REPLACE FUNCTION public.trg_ferias_escala()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  DELETE FROM public.escala_dias WHERE funcionario_id = NEW.funcionario_id AND data >= hoje AND NOT manual;
  PERFORM public.fn_gerar_escala_5x2(NEW.tenant_id, hoje, hoje + 60, false);
  RETURN NEW;
END $function$
;

CREATE OR REPLACE FUNCTION public.trg_funcionario_escala()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF NEW.status = 'demitido' OR NEW.escala_tipo <> '5x2' OR NEW.data_demissao IS NOT NULL THEN
    DELETE FROM public.escala_dias WHERE funcionario_id = NEW.id AND data > coalesce(NEW.data_demissao, hoje) AND NOT manual;
    IF NEW.escala_tipo <> '5x2' OR NEW.status = 'demitido' THEN RETURN NEW; END IF;
  END IF;
  PERFORM public.fn_gerar_escala_5x2(NEW.tenant_id, hoje, hoje + 60, false);
  RETURN NEW;
END $function$
;

CREATE OR REPLACE FUNCTION public.trocar_dia_escala(_tenant uuid, _func uuid, _data date, _tipo text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  IF _tipo NOT IN ('trabalho','folga','ferias') THEN RAISE EXCEPTION 'Tipo inválido'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.funcionarios WHERE id = _func AND tenant_id = _tenant) THEN RAISE EXCEPTION 'Funcionário não encontrado'; END IF;
  INSERT INTO public.escala_dias (tenant_id, funcionario_id, data, tipo, manual) VALUES (_tenant, _func, _data, _tipo, true)
  ON CONFLICT (funcionario_id, data) DO UPDATE SET tipo = EXCLUDED.tipo, manual = true;
  RETURN true;
END $function$
;

CREATE TRIGGER trg_funcionario_escala AFTER INSERT OR UPDATE OF status, escala_tipo, data_admissao, data_demissao ON public.funcionarios
  FOR EACH ROW EXECUTE FUNCTION public.trg_funcionario_escala();
CREATE TRIGGER trg_ferias_escala AFTER INSERT OR UPDATE OF status, data_inicio_gozo, data_fim_gozo ON public.funcionario_ferias
  FOR EACH ROW EXECUTE FUNCTION public.trg_ferias_escala();

REVOKE EXECUTE ON FUNCTION public.fn_atribuir_folgas_5x2(uuid), public.fn_gerar_escala_5x2(uuid,date,date,boolean), public.fn_escala_5x2_automatica(), public.trg_funcionario_escala(), public.trg_ferias_escala() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.gerar_escala_5x2(uuid,date,date,boolean), public.set_escala_funcionario(uuid,uuid,text,smallint[]), public.trocar_dia_escala(uuid,uuid,date,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gerar_escala_5x2(uuid,date,date,boolean), public.set_escala_funcionario(uuid,uuid,text,smallint[]), public.trocar_dia_escala(uuid,uuid,date,text) TO authenticated;
SELECT cron.schedule('auto-escala-5x2', '0 8 * * 1', $$SELECT public.fn_escala_5x2_automatica()$$);
