ALTER TABLE public.configuracoes_fiscais
  ADD COLUMN IF NOT EXISTS contingencia_manual boolean NOT NULL DEFAULT false;

ALTER TABLE public.notas_fiscais
  ADD COLUMN IF NOT EXISTS contingencia boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS forma_emissao text,
  ADD COLUMN IF NOT EXISTS emitida_offline_em timestamptz;