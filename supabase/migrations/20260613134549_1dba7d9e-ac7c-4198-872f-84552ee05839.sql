ALTER TABLE public.pagamentos_venda
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'pago',
  ADD COLUMN IF NOT EXISTS provider text,
  ADD COLUMN IF NOT EXISTS provider_id text,
  ADD COLUMN IF NOT EXISTS qr_code_payload text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_pagamentos_venda_provider_id ON public.pagamentos_venda(provider_id) WHERE provider_id IS NOT NULL;