INSERT INTO public.financeiro_taxas_maquininhas
  (tenant_id, nome_maquininha, metodo, parcelas, taxa_porcentagem, taxa_fixa_centavos, ativo)
SELECT m.tenant_id, m.nome, v.metodo, 1, v.taxa, 0, COALESCE(m.ativa, true)
FROM public.maquininhas_taxas m
CROSS JOIN LATERAL (VALUES
  ('debito',        m.debito_taxa),
  ('credito_vista', m.credito_avista_taxa),
  ('pix',           m.pix_taxa)
) AS v(metodo, taxa)
WHERE v.taxa IS NOT NULL AND v.taxa > 0
  AND EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = m.tenant_id)
ON CONFLICT DO NOTHING;

ALTER TABLE public.maquininhas_taxas RENAME TO _deprecated_maquininhas_taxas;

CREATE INDEX IF NOT EXISTS idx_ftm_lookup
  ON public.financeiro_taxas_maquininhas (tenant_id, nome_maquininha, metodo, parcelas)
  WHERE ativo = true;

