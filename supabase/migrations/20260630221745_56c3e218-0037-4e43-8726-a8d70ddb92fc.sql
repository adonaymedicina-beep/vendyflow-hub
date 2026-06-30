CREATE TABLE IF NOT EXISTS public.ncm_referencia (
  codigo TEXT PRIMARY KEY,
  descricao TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ncm_referencia_codigo_check CHECK (codigo ~ '^[0-9]{8}$')
);

CREATE INDEX IF NOT EXISTS idx_ncm_referencia_descricao_trgm
  ON public.ncm_referencia USING gin (descricao gin_trgm_ops);

GRANT SELECT ON public.ncm_referencia TO authenticated;
GRANT ALL ON public.ncm_referencia TO service_role;

ALTER TABLE public.ncm_referencia ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ncm_referencia_read_authenticated"
  ON public.ncm_referencia FOR SELECT TO authenticated USING (true);
