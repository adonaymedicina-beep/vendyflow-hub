ALTER TABLE public.produtos DROP CONSTRAINT IF EXISTS produtos_codigo_barras_key;
CREATE UNIQUE INDEX IF NOT EXISTS produtos_tenant_codigo_barras_uidx
  ON public.produtos (tenant_id, codigo_barras)
  WHERE codigo_barras IS NOT NULL;