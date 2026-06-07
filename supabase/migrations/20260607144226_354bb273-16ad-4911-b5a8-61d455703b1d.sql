ALTER TABLE public.caixa_sessoes 
ADD COLUMN IF NOT EXISTS saldo_declarado INTEGER,
ADD COLUMN IF NOT EXISTS diferenca INTEGER,
ADD COLUMN IF NOT EXISTS reaberto_em TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS reaberto_por UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS audit_log JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.caixa_sessoes.saldo_declarado IS 'Saldo informado pelo operador no fechamento';
COMMENT ON COLUMN public.caixa_sessoes.diferenca IS 'Diferença entre saldo esperado e declarado';
COMMENT ON COLUMN public.caixa_sessoes.reaberto_em IS 'Data da última reabertura administrativa';
COMMENT ON COLUMN public.caixa_sessoes.reaberto_por IS 'Usuário admin que realizou a reabertura';

-- Ensure real-time is enabled for these tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.caixa_sessoes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.caixa_movimentacoes;
