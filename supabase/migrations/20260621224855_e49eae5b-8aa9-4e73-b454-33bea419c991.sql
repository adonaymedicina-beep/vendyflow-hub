
-- ============ 1. SCORE RFV em clientes ============
ALTER TABLE public.clientes
  ADD COLUMN IF NOT EXISTS score_rfv INTEGER DEFAULT 0 CHECK (score_rfv >= 0 AND score_rfv <= 100),
  ADD COLUMN IF NOT EXISTS recencia_score INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS frequencia_score INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS valor_score INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS proxima_compra_prevista DATE,
  ADD COLUMN IF NOT EXISTS probabilidade_recompra NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS rfv_atualizado_em TIMESTAMPTZ;

-- Função para recalcular RFV de um tenant
CREATE OR REPLACE FUNCTION public.recalc_rfv_tenant(_tenant_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
  v_max_compras BIGINT;
  v_max_valor BIGINT;
  r RECORD;
  v_dias INT;
  v_r INT; v_f INT; v_v INT;
  v_score INT;
  v_intervalo_medio NUMERIC;
BEGIN
  SELECT COALESCE(MAX(vendas_count),1), COALESCE(MAX(total_compras),1)
    INTO v_max_compras, v_max_valor
    FROM public.clientes WHERE tenant_id = _tenant_id;

  FOR r IN SELECT id, ultima_compra, vendas_count, total_compras, created_at
           FROM public.clientes WHERE tenant_id = _tenant_id
  LOOP
    v_dias := COALESCE(EXTRACT(DAY FROM (now() - r.ultima_compra))::INT, 999);
    v_r := GREATEST(0, 100 - LEAST(v_dias, 180) * 100 / 180);
    v_f := LEAST(100, (COALESCE(r.vendas_count,0) * 100 / GREATEST(v_max_compras,1))::INT);
    v_v := LEAST(100, (COALESCE(r.total_compras,0) * 100 / GREATEST(v_max_valor,1))::INT);
    v_score := ((v_r + v_f + v_v) / 3)::INT;

    v_intervalo_medio := CASE WHEN COALESCE(r.vendas_count,0) > 1
      THEN EXTRACT(EPOCH FROM (r.ultima_compra - r.created_at)) / 86400.0 / GREATEST(r.vendas_count-1,1)
      ELSE NULL END;

    UPDATE public.clientes SET
      recencia_score = v_r,
      frequencia_score = v_f,
      valor_score = v_v,
      score_rfv = v_score,
      proxima_compra_prevista = CASE WHEN v_intervalo_medio IS NOT NULL AND r.ultima_compra IS NOT NULL
        THEN (r.ultima_compra + (v_intervalo_medio || ' days')::INTERVAL)::DATE ELSE NULL END,
      probabilidade_recompra = GREATEST(0, LEAST(100, (v_r * 0.5 + v_f * 0.3 + v_v * 0.2)))::NUMERIC(5,2),
      rfv_atualizado_em = now()
    WHERE id = r.id;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- ============ 2. CATÁLOGO PÚBLICO ============
CREATE TABLE public.catalogo_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  loja_id UUID NOT NULL REFERENCES public.lojas(id) ON DELETE CASCADE UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  ativo BOOLEAN NOT NULL DEFAULT false,
  titulo TEXT,
  descricao TEXT,
  cor_primaria TEXT DEFAULT '#0D1B3E',
  banner_url TEXT,
  logo_url TEXT,
  whatsapp_pedido TEXT,
  mostrar_preco BOOLEAN NOT NULL DEFAULT true,
  mostrar_estoque BOOLEAN NOT NULL DEFAULT false,
  instagram TEXT,
  endereco TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.catalogo_config TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.catalogo_config TO authenticated;
GRANT ALL ON public.catalogo_config TO service_role;

ALTER TABLE public.catalogo_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Público lê catálogo ativo"
  ON public.catalogo_config FOR SELECT TO anon
  USING (ativo = true);

CREATE POLICY "Tenant gerencia catálogo"
  ON public.catalogo_config FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));

-- política pública: ler produtos quando loja tem catálogo ativo
CREATE POLICY "Público lê produtos de catálogo ativo"
  ON public.produtos FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM public.catalogo_config c
    WHERE c.tenant_id = produtos.tenant_id AND c.ativo = true
  ));

CREATE POLICY "Público lê variantes de catálogo ativo"
  ON public.produto_variantes FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM public.produtos p
    JOIN public.catalogo_config c ON c.tenant_id = p.tenant_id
    WHERE p.id = produto_variantes.produto_id AND c.ativo = true
  ));

CREATE POLICY "Público lê fotos de catálogo ativo"
  ON public.fotos_produto FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM public.produtos p
    JOIN public.catalogo_config c ON c.tenant_id = p.tenant_id
    WHERE p.id = fotos_produto.produto_id AND c.ativo = true
  ));

CREATE TRIGGER trg_catalogo_config_updated BEFORE UPDATE ON public.catalogo_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ 3. CSAT por TOKEN ============
CREATE TABLE public.csat_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  loja_id UUID REFERENCES public.lojas(id) ON DELETE SET NULL,
  token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL,
  atendente_id UUID REFERENCES public.funcionarios(id) ON DELETE SET NULL,
  canal TEXT,
  contexto TEXT,
  expira_em TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  respondido BOOLEAN NOT NULL DEFAULT false,
  enviado_em TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.csat_tokens TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.csat_tokens TO authenticated;
GRANT ALL ON public.csat_tokens TO service_role;

ALTER TABLE public.csat_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Público lê token válido"
  ON public.csat_tokens FOR SELECT TO anon
  USING (expira_em > now() AND respondido = false);

CREATE POLICY "Tenant gerencia tokens csat"
  ON public.csat_tokens FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));

CREATE TABLE public.csat_respostas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  token_id UUID NOT NULL REFERENCES public.csat_tokens(id) ON DELETE CASCADE,
  loja_id UUID REFERENCES public.lojas(id) ON DELETE SET NULL,
  cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL,
  atendente_id UUID REFERENCES public.funcionarios(id) ON DELETE SET NULL,
  nota INTEGER NOT NULL CHECK (nota BETWEEN 1 AND 5),
  comentario TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT INSERT ON public.csat_respostas TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.csat_respostas TO authenticated;
GRANT ALL ON public.csat_respostas TO service_role;

ALTER TABLE public.csat_respostas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Público insere resposta de token válido"
  ON public.csat_respostas FOR INSERT TO anon
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.csat_tokens t
    WHERE t.id = csat_respostas.token_id
      AND t.tenant_id = csat_respostas.tenant_id
      AND t.expira_em > now()
      AND t.respondido = false
  ));

CREATE POLICY "Tenant vê respostas csat"
  ON public.csat_respostas FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()));

-- ao inserir resposta, marca token como respondido
CREATE OR REPLACE FUNCTION public.csat_marcar_respondido()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.csat_tokens SET respondido = true WHERE id = NEW.token_id;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_csat_resposta_marca AFTER INSERT ON public.csat_respostas
  FOR EACH ROW EXECUTE FUNCTION public.csat_marcar_respondido();

CREATE INDEX idx_csat_tokens_token ON public.csat_tokens(token);
CREATE INDEX idx_catalogo_slug ON public.catalogo_config(slug);
CREATE INDEX idx_clientes_score_rfv ON public.clientes(tenant_id, score_rfv DESC);
