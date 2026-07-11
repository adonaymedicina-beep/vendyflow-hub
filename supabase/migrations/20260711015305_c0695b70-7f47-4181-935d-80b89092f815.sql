
ALTER TABLE public.pagamentos_venda
  ADD COLUMN IF NOT EXISTS maquininha_nome text,
  ADD COLUMN IF NOT EXISTS taxa_porcentagem_aplicada numeric(5,2),
  ADD COLUMN IF NOT EXISTS taxa_fixa_aplicada_centavos integer DEFAULT 0;

COMMENT ON COLUMN public.pagamentos_venda.maquininha_nome IS 'Nome da maquininha usada no momento da venda (snapshot histórico).';
COMMENT ON COLUMN public.pagamentos_venda.taxa_porcentagem_aplicada IS 'Taxa percentual efetivamente aplicada no momento da venda (histórico imutável).';
COMMENT ON COLUMN public.pagamentos_venda.taxa_fixa_aplicada_centavos IS 'Taxa fixa em centavos aplicada no momento da venda (histórico imutável).';
