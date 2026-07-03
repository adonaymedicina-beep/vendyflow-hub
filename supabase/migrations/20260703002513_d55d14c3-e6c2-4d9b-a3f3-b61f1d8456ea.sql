
-- 1) Tabela metas_parametros (uma linha por tenant)
CREATE TABLE IF NOT EXISTS public.metas_parametros (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL UNIQUE,
  margem_lucro numeric(5,2) NOT NULL DEFAULT 20,
  margem_seguranca numeric(5,2) NOT NULL DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.metas_parametros TO authenticated;
GRANT ALL ON public.metas_parametros TO service_role;

ALTER TABLE public.metas_parametros ENABLE ROW LEVEL SECURITY;

CREATE POLICY "metas_parametros_tenant_isolation"
  ON public.metas_parametros
  FOR ALL
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.set_updated_at_metas_parametros()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_metas_parametros_updated_at ON public.metas_parametros;
CREATE TRIGGER trg_metas_parametros_updated_at
  BEFORE UPDATE ON public.metas_parametros
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_metas_parametros();

-- 2) Migração idempotente metas_loja -> metas (centavos -> reais)
-- Para cada linha de metas_loja, criar meta mensal em public.metas se ainda não existir
-- uma meta equivalente (mesmo tenant/loja/mes/vendedora_id null/tipo_periodo='mes').
INSERT INTO public.metas (tenant_id, loja_id, vendedora_id, tipo_periodo, valor_meta, data_inicio, data_fim, ativo)
SELECT
  ml.tenant_id,
  ml.loja_id,
  NULL::uuid AS vendedora_id,
  'mes' AS tipo_periodo,
  (ml.valor_meta::numeric / 100.0) AS valor_meta,
  make_date(ml.ano, ml.mes, 1) AS data_inicio,
  (make_date(ml.ano, ml.mes, 1) + INTERVAL '1 month' - INTERVAL '1 day')::date AS data_fim,
  true
FROM public.metas_loja ml
WHERE ml.valor_meta IS NOT NULL
  AND ml.valor_meta > 0
  AND NOT EXISTS (
    SELECT 1 FROM public.metas m
    WHERE m.tenant_id = ml.tenant_id
      AND COALESCE(m.loja_id::text, '') = COALESCE(ml.loja_id::text, '')
      AND m.vendedora_id IS NULL
      AND m.tipo_periodo = 'mes'
      AND m.data_inicio = make_date(ml.ano, ml.mes, 1)
      AND m.ativo = true
  );
