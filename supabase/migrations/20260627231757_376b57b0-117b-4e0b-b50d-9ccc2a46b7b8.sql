
ALTER TABLE public.waitlist
  ADD COLUMN IF NOT EXISTS origem TEXT,
  ADD COLUMN IF NOT EXISTS convertido_em TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS waitlist_convertido_em_idx ON public.waitlist(convertido_em);
CREATE INDEX IF NOT EXISTS waitlist_origem_idx ON public.waitlist(origem);
