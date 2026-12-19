-- Colunas de public.waitlist que existiam no banco original (criadas fora das migrations).
ALTER TABLE public.waitlist
  ADD COLUMN IF NOT EXISTS origem text,
  ADD COLUMN IF NOT EXISTS convertido_em timestamptz,
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL;
