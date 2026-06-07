CREATE TABLE IF NOT EXISTS public.estoque_classificacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  produto_id UUID NOT NULL,
  classificacao TEXT NOT NULL DEFAULT 'normal',
  recomendacao TEXT NOT NULL DEFAULT 'manter',
  justificativa TEXT,
  giro_dias INTEGER,
  estoque_atual INTEGER DEFAULT 0,
  vendas_30d INTEGER DEFAULT 0,
  ultima_venda TIMESTAMPTZ,
  calculado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, produto_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.estoque_classificacao TO authenticated;
GRANT ALL ON public.estoque_classificacao TO service_role;

ALTER TABLE public.estoque_classificacao ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members read estoque_classificacao"
  ON public.estoque_classificacao FOR SELECT
  TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));

CREATE POLICY "Service role manages estoque_classificacao"
  ON public.estoque_classificacao FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

CREATE INDEX idx_estoque_classificacao_tenant ON public.estoque_classificacao(tenant_id);
CREATE INDEX idx_estoque_classificacao_recomendacao ON public.estoque_classificacao(tenant_id, recomendacao);