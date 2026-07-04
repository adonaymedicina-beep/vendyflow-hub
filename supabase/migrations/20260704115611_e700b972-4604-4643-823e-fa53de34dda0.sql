
ALTER TABLE public.lubot_config
  ADD COLUMN IF NOT EXISTS ativa boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS formalidade text NOT NULL DEFAULT 'equilibrada',
  ADD COLUMN IF NOT EXISTS nivel_emoji text NOT NULL DEFAULT 'moderado',
  ADD COLUMN IF NOT EXISTS saudacao text,
  ADD COLUMN IF NOT EXISTS analisar_historico boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS considerar_avaliacoes boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS construir_memoria boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS cadastrar_cliente_novo boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS campos_cliente_novo jsonb NOT NULL DEFAULT '["nome","aniversario"]'::jsonb,
  ADD COLUMN IF NOT EXISTS responde_precos boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS responde_estoque boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS responde_promocoes boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS responde_horario_endereco boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS responde_pagamento boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ic_upsell boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ic_crosssell boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ic_novidades boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ic_lancamentos boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ic_mais_vendidos boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ic_relacionados boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ic_premium boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ic_mais_baratos boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS produto_nao_encontrado text NOT NULL DEFAULT 'similares',
  ADD COLUMN IF NOT EXISTS handoff_compra boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS handoff_reclamacao boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS handoff_pede_atendente boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS handoff_duvida_desconhecida boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS mensagem_transferencia text,
  ADD COLUMN IF NOT EXISTS recuperacao_ativa boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS recuperacao_minutos integer NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS recuperacao_mensagem text;

CREATE TABLE IF NOT EXISTS public.lubot_faq (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  loja_id uuid REFERENCES public.lojas(id) ON DELETE CASCADE,
  pergunta text NOT NULL,
  resposta text NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lubot_faq TO authenticated;
GRANT ALL ON public.lubot_faq TO service_role;

ALTER TABLE public.lubot_faq ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS isolamento_tenant ON public.lubot_faq;
CREATE POLICY isolamento_tenant ON public.lubot_faq
  FOR ALL
  USING (tenant_id = my_tenant_id())
  WITH CHECK (tenant_id = my_tenant_id());

CREATE INDEX IF NOT EXISTS lubot_faq_tenant_idx ON public.lubot_faq (tenant_id, loja_id, ordem);
