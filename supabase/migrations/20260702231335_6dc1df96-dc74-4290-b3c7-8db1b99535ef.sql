
CREATE TABLE IF NOT EXISTS public.metas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  loja_id uuid NULL,
  vendedora_id uuid NULL,
  tipo_periodo text NOT NULL CHECK (tipo_periodo IN ('dia','semana','mes')),
  valor_meta numeric(12,2) NOT NULL CHECK (valor_meta > 0),
  data_inicio date NOT NULL,
  data_fim date NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (data_fim >= data_inicio)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.metas TO authenticated;
GRANT ALL ON public.metas TO service_role;

ALTER TABLE public.metas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "metas_tenant_isolation" ON public.metas
  FOR ALL
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_metas_tenant_periodo ON public.metas (tenant_id, data_inicio, data_fim);
CREATE INDEX IF NOT EXISTS idx_metas_tenant_vendedora ON public.metas (tenant_id, vendedora_id);

CREATE TRIGGER trg_metas_updated_at
  BEFORE UPDATE ON public.metas
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.fn_metas_no_overlap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.ativo = false THEN
    RETURN NEW;
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.metas m
    WHERE m.tenant_id = NEW.tenant_id
      AND m.ativo = true
      AND m.tipo_periodo = NEW.tipo_periodo
      AND m.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
      AND m.loja_id IS NOT DISTINCT FROM NEW.loja_id
      AND m.vendedora_id IS NOT DISTINCT FROM NEW.vendedora_id
      AND m.data_inicio <= NEW.data_fim
      AND m.data_fim >= NEW.data_inicio
  ) THEN
    RAISE EXCEPTION 'Já existe uma meta ativa para este escopo com intervalo de datas sobreposto.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_metas_no_overlap
  BEFORE INSERT OR UPDATE ON public.metas
  FOR EACH ROW EXECUTE FUNCTION public.fn_metas_no_overlap();
