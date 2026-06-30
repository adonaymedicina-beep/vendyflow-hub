
-- 1. Adiciona coluna de valor por nota excedente por plano
ALTER TABLE public.plan_prices
  ADD COLUMN IF NOT EXISTS valor_por_nota_excedente_cents integer NOT NULL DEFAULT 0;

UPDATE public.plan_prices SET valor_por_nota_excedente_cents = 25 WHERE plan = 'starter';
UPDATE public.plan_prices SET valor_por_nota_excedente_cents = 20 WHERE plan = 'profissional';
UPDATE public.plan_prices SET valor_por_nota_excedente_cents = 15 WHERE plan = 'empresarial';

-- 2. Function: calcula excedente fiscal do mês corrente e gera lançamento
CREATE OR REPLACE FUNCTION public.fn_calcular_excedente_fiscal()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _cfg record;
  _valor_unit_cents integer;
  _excedente_qtd integer;
  _total_cents integer;
  _ja_lancado boolean;
  _competencia_label text := to_char(now(), 'MM/YYYY');
  _gerados integer := 0;
BEGIN
  FOR _cfg IN
    SELECT cf.tenant_id,
           cf.notas_emitidas_mes_atual,
           cf.limite_notas_mes,
           t.plan
    FROM public.configuracoes_fiscais cf
    JOIN public.tenants t ON t.id = cf.tenant_id
    WHERE cf.ativo = true
      AND cf.limite_notas_mes IS NOT NULL
      AND cf.notas_emitidas_mes_atual > cf.limite_notas_mes
  LOOP
    _excedente_qtd := GREATEST(0, _cfg.notas_emitidas_mes_atual - _cfg.limite_notas_mes);
    IF _excedente_qtd <= 0 THEN
      CONTINUE;
    END IF;

    SELECT valor_por_nota_excedente_cents INTO _valor_unit_cents
    FROM public.plan_prices
    WHERE plan = _cfg.plan
      AND ativo = true
    ORDER BY billing_cycle
    LIMIT 1;

    IF _valor_unit_cents IS NULL OR _valor_unit_cents = 0 THEN
      CONTINUE;
    END IF;

    _total_cents := _excedente_qtd * _valor_unit_cents;

    -- Idempotência: não duplicar se já lançado para esta competência
    SELECT EXISTS(
      SELECT 1 FROM public.lancamentos_financeiros
      WHERE tenant_id = _cfg.tenant_id
        AND categoria = 'Excedente Fiscal'
        AND descricao LIKE '%' || _competencia_label || '%'
    ) INTO _ja_lancado;

    IF _ja_lancado THEN
      CONTINUE;
    END IF;

    INSERT INTO public.lancamentos_financeiros(
      tenant_id, tipo, valor, descricao, categoria,
      data_vencimento, status
    ) VALUES (
      _cfg.tenant_id,
      'despesa',
      _total_cents,
      format('Excedente fiscal %s — %s notas acima do limite (R$ %s/nota)',
        _competencia_label,
        _excedente_qtd,
        to_char(_valor_unit_cents::numeric/100, 'FM0D00')),
      'Excedente Fiscal',
      (date_trunc('month', now()) + interval '1 month' + interval '9 days')::date,
      'pendente'
    );

    _gerados := _gerados + 1;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'lancamentos_gerados', _gerados, 'competencia', _competencia_label);
END;
$$;

REVOKE ALL ON FUNCTION public.fn_calcular_excedente_fiscal() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_calcular_excedente_fiscal() TO service_role;

-- 3. Agenda pg_cron: último dia do mês às 23:50 (antes do reset do dia 1 às 00:05)
SELECT public.safe_unschedule('calcular-excedente-fiscal');
SELECT cron.schedule(
  'calcular-excedente-fiscal',
  '50 23 28-31 * *',
  $cron$
    DO $inner$
    BEGIN
      IF (CURRENT_DATE + 1) = date_trunc('month', CURRENT_DATE + interval '1 month')::date THEN
        PERFORM public.fn_calcular_excedente_fiscal();
      END IF;
    END
    $inner$;
  $cron$
);
