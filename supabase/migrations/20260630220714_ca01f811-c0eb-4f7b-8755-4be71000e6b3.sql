
-- 1. configuracoes_fiscais
CREATE TABLE public.configuracoes_fiscais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  ativo boolean NOT NULL DEFAULT false,
  cnpj text NOT NULL,
  razao_social text NOT NULL,
  nome_fantasia text,
  inscricao_estadual text,
  regime_tributario text NOT NULL CHECK (regime_tributario IN ('simples_nacional','lucro_presumido','lucro_real')),
  uf text NOT NULL,
  logradouro text,
  numero text,
  complemento text,
  bairro text,
  cidade text,
  cep text,
  certificado_validade date,
  certificado_status text NOT NULL DEFAULT 'pendente' CHECK (certificado_status IN ('pendente','valido','vencido','invalido')),
  focus_nfe_empresa_id text,
  limite_notas_mes integer NOT NULL DEFAULT 150,
  notas_emitidas_mes_atual integer NOT NULL DEFAULT 0,
  ibs_cbs_habilitado boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unique_tenant_fiscal UNIQUE (tenant_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.configuracoes_fiscais TO authenticated;
GRANT ALL ON public.configuracoes_fiscais TO service_role;

ALTER TABLE public.configuracoes_fiscais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "isolamento_tenant" ON public.configuracoes_fiscais
  FOR ALL USING (tenant_id = my_tenant_id());

CREATE TRIGGER trg_configuracoes_fiscais_updated_at
  BEFORE UPDATE ON public.configuracoes_fiscais
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. ALTER produtos
ALTER TABLE public.produtos
  ADD COLUMN IF NOT EXISTS ncm text,
  ADD COLUMN IF NOT EXISTS cfop text DEFAULT '5102',
  ADD COLUMN IF NOT EXISTS csosn text,
  ADD COLUMN IF NOT EXISTS origem_mercadoria smallint,
  ADD COLUMN IF NOT EXISTS unidade_medida text NOT NULL DEFAULT 'UN',
  ADD COLUMN IF NOT EXISTS ibs_cbs jsonb;

ALTER TABLE public.produtos
  ADD CONSTRAINT produtos_ncm_format_check CHECK (ncm IS NULL OR char_length(ncm) = 8),
  ADD CONSTRAINT produtos_origem_mercadoria_check CHECK (origem_mercadoria IS NULL OR (origem_mercadoria BETWEEN 0 AND 8));

-- 3. notas_fiscais
CREATE TABLE public.notas_fiscais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  venda_id uuid REFERENCES public.vendas(id),
  tipo text NOT NULL CHECK (tipo IN ('nfce','nfe_devolucao','nfe_complementar')),
  numero text,
  serie text,
  chave_acesso text,
  status text NOT NULL DEFAULT 'processando' CHECK (status IN ('processando','autorizada','rejeitada','cancelada','denegada')),
  focus_nfe_ref text,
  xml_url text,
  danfe_url text,
  valor_total numeric(10,2) NOT NULL,
  motivo_rejeicao text,
  data_emissao timestamptz,
  data_cancelamento timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notas_fiscais TO authenticated;
GRANT ALL ON public.notas_fiscais TO service_role;

ALTER TABLE public.notas_fiscais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "isolamento_tenant" ON public.notas_fiscais
  FOR ALL USING (tenant_id = my_tenant_id());

CREATE TRIGGER trg_notas_fiscais_updated_at
  BEFORE UPDATE ON public.notas_fiscais
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Índices
CREATE INDEX idx_notas_fiscais_tenant_id ON public.notas_fiscais(tenant_id);
CREATE INDEX idx_notas_fiscais_venda_id ON public.notas_fiscais(venda_id);
CREATE INDEX idx_produtos_ncm ON public.produtos(ncm) WHERE ncm IS NOT NULL;

-- 5. Trigger incremento contador
CREATE OR REPLACE FUNCTION public.fn_incrementar_notas_emitidas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'autorizada' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'autorizada') THEN
    UPDATE public.configuracoes_fiscais
      SET notas_emitidas_mes_atual = notas_emitidas_mes_atual + 1,
          updated_at = now()
      WHERE tenant_id = NEW.tenant_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_incrementar_notas_emitidas
  AFTER INSERT OR UPDATE OF status ON public.notas_fiscais
  FOR EACH ROW EXECUTE FUNCTION public.fn_incrementar_notas_emitidas();

-- 6. pg_cron job de reset mensal
SELECT cron.schedule(
  'reset-notas-emitidas-mensal',
  '5 0 1 * *',
  $cron$ UPDATE public.configuracoes_fiscais SET notas_emitidas_mes_atual = 0, updated_at = now(); $cron$
);
