
-- =====================================================
-- SPRINT A: Quick Wins (sem dependência externa)
-- =====================================================

-- 1) UPSELL / COMPRE JUNTO
CREATE TABLE public.upsell_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  produto_ancora_id uuid NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  produto_sugerido_id uuid NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  desconto_percentual numeric(5,2) DEFAULT 0,
  prioridade integer DEFAULT 1,
  ativo boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(produto_ancora_id, produto_sugerido_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.upsell_config TO authenticated;
GRANT ALL ON public.upsell_config TO service_role;
ALTER TABLE public.upsell_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.upsell_config FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());
CREATE INDEX idx_upsell_config_ancora ON public.upsell_config(produto_ancora_id) WHERE ativo = true;

CREATE TABLE public.upsell_eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  upsell_config_id uuid REFERENCES public.upsell_config(id) ON DELETE SET NULL,
  venda_id uuid,
  produto_ancora_id uuid,
  produto_sugerido_id uuid,
  aceito boolean DEFAULT false,
  valor_ganho integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.upsell_eventos TO authenticated;
GRANT ALL ON public.upsell_eventos TO service_role;
ALTER TABLE public.upsell_eventos ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.upsell_eventos FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());
CREATE INDEX idx_upsell_eventos_tenant_data ON public.upsell_eventos(tenant_id, created_at DESC);

-- 2) CRM SEGMENTOS
CREATE TABLE public.segmentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  nome text NOT NULL,
  descricao text,
  cor text DEFAULT '#1D9E75',
  tipo text NOT NULL DEFAULT 'manual',
  regras jsonb DEFAULT '{}'::jsonb,
  total_clientes integer DEFAULT 0,
  ativo boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.segmentos TO authenticated;
GRANT ALL ON public.segmentos TO service_role;
ALTER TABLE public.segmentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.segmentos FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());

CREATE TABLE public.cliente_segmento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  segmento_id uuid NOT NULL REFERENCES public.segmentos(id) ON DELETE CASCADE,
  origem text DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(cliente_id, segmento_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cliente_segmento TO authenticated;
GRANT ALL ON public.cliente_segmento TO service_role;
ALTER TABLE public.cliente_segmento ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.cliente_segmento FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());
CREATE INDEX idx_cliente_segmento_seg ON public.cliente_segmento(segmento_id);

-- 3) ESTOQUE — LOTES + ALERTAS
CREATE TABLE public.produto_lotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  produto_id uuid NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  loja_id uuid REFERENCES public.lojas(id) ON DELETE SET NULL,
  codigo_lote text NOT NULL,
  quantidade integer NOT NULL DEFAULT 0,
  data_fabricacao date,
  data_validade date,
  custo_unitario integer DEFAULT 0,
  fornecedor text,
  observacoes text,
  ativo boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.produto_lotes TO authenticated;
GRANT ALL ON public.produto_lotes TO service_role;
ALTER TABLE public.produto_lotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.produto_lotes FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());
CREATE INDEX idx_produto_lotes_validade ON public.produto_lotes(tenant_id, data_validade) WHERE ativo = true AND data_validade IS NOT NULL;

CREATE TABLE public.estoque_alertas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  produto_id uuid REFERENCES public.produtos(id) ON DELETE CASCADE,
  lote_id uuid REFERENCES public.produto_lotes(id) ON DELETE CASCADE,
  loja_id uuid REFERENCES public.lojas(id) ON DELETE SET NULL,
  tipo text NOT NULL,
  severidade text NOT NULL DEFAULT 'media',
  titulo text NOT NULL,
  mensagem text,
  dados jsonb DEFAULT '{}'::jsonb,
  resolvido boolean DEFAULT false,
  resolvido_em timestamptz,
  resolvido_por uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.estoque_alertas TO authenticated;
GRANT ALL ON public.estoque_alertas TO service_role;
ALTER TABLE public.estoque_alertas ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.estoque_alertas FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());
CREATE INDEX idx_estoque_alertas_pendentes ON public.estoque_alertas(tenant_id, created_at DESC) WHERE resolvido = false;

-- 4) WHATSAPP ENVIO LOGS
CREATE TABLE public.whatsapp_envio_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  destinatario text NOT NULL,
  template text,
  conteudo text,
  contexto text,
  contexto_id uuid,
  status text NOT NULL DEFAULT 'enviado',
  erro text,
  message_id text,
  custo_centavos integer DEFAULT 0,
  metadata jsonb DEFAULT '{}'::jsonb,
  enviado_em timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.whatsapp_envio_logs TO authenticated;
GRANT ALL ON public.whatsapp_envio_logs TO service_role;
ALTER TABLE public.whatsapp_envio_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.whatsapp_envio_logs FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());
CREATE INDEX idx_whatsapp_logs_tenant_data ON public.whatsapp_envio_logs(tenant_id, enviado_em DESC);

-- 5) CANCELLATION REQUESTS
CREATE TABLE public.cancellation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  solicitado_por uuid NOT NULL,
  motivo text NOT NULL,
  feedback text,
  data_efetivacao date,
  status text NOT NULL DEFAULT 'pendente',
  processado_por uuid,
  processado_em timestamptz,
  observacao_interna text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cancellation_requests TO authenticated;
GRANT ALL ON public.cancellation_requests TO service_role;
ALTER TABLE public.cancellation_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.cancellation_requests FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());

-- 6) LIMITES DE DESCONTO
CREATE TABLE public.role_discount_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  role text NOT NULL,
  desconto_max_percentual numeric(5,2) NOT NULL DEFAULT 0,
  exige_aprovacao boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.role_discount_limits TO authenticated;
GRANT ALL ON public.role_discount_limits TO service_role;
ALTER TABLE public.role_discount_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.role_discount_limits FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());

CREATE TABLE public.user_discount_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  desconto_max_percentual numeric(5,2) NOT NULL DEFAULT 0,
  exige_aprovacao boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_discount_limits TO authenticated;
GRANT ALL ON public.user_discount_limits TO service_role;
ALTER TABLE public.user_discount_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.user_discount_limits FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());

-- 7) NPS TEMPLATES
CREATE TABLE public.nps_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  nome text NOT NULL,
  contexto text NOT NULL DEFAULT 'pos_venda',
  pergunta text NOT NULL,
  pergunta_complementar text,
  mensagem_agradecimento text,
  delay_horas integer DEFAULT 48,
  ativo boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nps_templates TO authenticated;
GRANT ALL ON public.nps_templates TO service_role;
ALTER TABLE public.nps_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolamento_tenant ON public.nps_templates FOR ALL USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());

-- 8) IMPORTAÇÃO CSV — adicionar coluna tipo em migration_jobs
ALTER TABLE public.migration_jobs ADD COLUMN IF NOT EXISTS tipo text NOT NULL DEFAULT 'produtos';

-- TRIGGERS updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_upd_upsell_config BEFORE UPDATE ON public.upsell_config FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_upd_segmentos BEFORE UPDATE ON public.segmentos FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_upd_produto_lotes BEFORE UPDATE ON public.produto_lotes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_upd_cancellation_requests BEFORE UPDATE ON public.cancellation_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_upd_role_discount_limits BEFORE UPDATE ON public.role_discount_limits FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_upd_user_discount_limits BEFORE UPDATE ON public.user_discount_limits FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_upd_nps_templates BEFORE UPDATE ON public.nps_templates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
