
-- 1. configuracoes_zapi: campos para multi-loja + IA
ALTER TABLE public.configuracoes_zapi
  ADD COLUMN IF NOT EXISTS loja_id uuid REFERENCES public.lojas(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS numero_whatsapp text,
  ADD COLUMN IF NOT EXISTS webhook_secret text DEFAULT encode(gen_random_bytes(24), 'hex'),
  ADD COLUMN IF NOT EXISTS ia_ativa boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS modo text NOT NULL DEFAULT 'ambos' CHECK (modo IN ('vendas','atendimento','ambos'));

CREATE INDEX IF NOT EXISTS idx_configuracoes_zapi_instance ON public.configuracoes_zapi(instance_id);
CREATE INDEX IF NOT EXISTS idx_configuracoes_zapi_tenant_loja ON public.configuracoes_zapi(tenant_id, loja_id);

-- 2. lubot_conversas: vincular loja + configuração + pausa IA + resumo
ALTER TABLE public.lubot_conversas
  ADD COLUMN IF NOT EXISTS loja_id uuid REFERENCES public.lojas(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS configuracao_id uuid REFERENCES public.configuracoes_zapi(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS ia_pausada boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS resumo text;

CREATE INDEX IF NOT EXISTS idx_lubot_conversas_loja_tel ON public.lubot_conversas(loja_id, telefone);

-- 3. lubot_mensagens: tool calls
ALTER TABLE public.lubot_mensagens
  ADD COLUMN IF NOT EXISTS tool_calls jsonb,
  ADD COLUMN IF NOT EXISTS tool_name text;

-- 4. lubot_config por loja (estender). Permitir 1 config por loja além do tenant-wide.
ALTER TABLE public.lubot_config
  ADD COLUMN IF NOT EXISTS loja_id uuid REFERENCES public.lojas(id) ON DELETE CASCADE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_lubot_config_tenant_loja
  ON public.lubot_config(tenant_id, COALESCE(loja_id, '00000000-0000-0000-0000-000000000000'::uuid));
