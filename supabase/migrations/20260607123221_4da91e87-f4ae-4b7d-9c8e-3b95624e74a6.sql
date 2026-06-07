-- 1. TABELAS DE RH
CREATE TABLE IF NOT EXISTS public.funcionarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  nome text NOT NULL,
  cpf text,
  rg text,
  data_nascimento date,
  data_admissao date NOT NULL,
  data_demissao date,
  cargo text NOT NULL,
  departamento text,
  salario_base integer NOT NULL DEFAULT 0, -- Em centavos
  tipo_contrato text NOT NULL DEFAULT 'clt' CHECK (tipo_contrato IN ('clt','pj','estagio','temporario','autonomo')),
  carga_horaria_semanal integer DEFAULT 44,
  status text NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo','ferias','afastado','demitido')),
  foto_url text,
  email text,
  telefone text,
  endereco jsonb,
  dados_bancarios jsonb,
  observacoes text,
  comissao_percentual decimal(5,2) DEFAULT 5.0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.funcionario_documentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  funcionario_id uuid REFERENCES public.funcionarios(id) ON DELETE CASCADE NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('contrato','rg','cpf','ctps','admissao','demissao','atestado','ferias','advertencia','outros')),
  nome_arquivo text NOT NULL,
  url text NOT NULL,
  tamanho_bytes integer,
  descricao text,
  vencimento date,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.funcionario_ferias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  funcionario_id uuid REFERENCES public.funcionarios(id) ON DELETE CASCADE NOT NULL,
  periodo_aquisitivo_inicio date NOT NULL,
  periodo_aquisitivo_fim date NOT NULL,
  data_inicio_gozo date,
  data_fim_gozo date,
  dias_direito integer NOT NULL DEFAULT 30,
  dias_usufruidos integer DEFAULT 0,
  dias_vendidos integer DEFAULT 0,
  status text NOT NULL DEFAULT 'aguardando' CHECK (status IN ('aguardando','agendado','em_gozo','concluido','vencido')),
  aprovado_por uuid REFERENCES auth.users(id),
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.funcionario_advertencias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  funcionario_id uuid REFERENCES public.funcionarios(id) ON DELETE CASCADE NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('verbal','escrita','suspensao')),
  motivo text NOT NULL,
  descricao text,
  data_ocorrencia date NOT NULL,
  data_advertencia date NOT NULL DEFAULT CURRENT_DATE,
  suspensao_dias integer,
  documento_url text,
  registrado_por uuid REFERENCES auth.users(id),
  ciencia_funcionario boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.registros_ponto (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  funcionario_id uuid REFERENCES public.funcionarios(id) ON DELETE CASCADE NOT NULL,
  loja_id uuid REFERENCES public.lojas(id),
  data date NOT NULL,
  entrada1 time,
  saida1 time,
  entrada2 time,
  saida2 time,
  entrada3 time,
  saida3 time,
  total_horas decimal(4,2),
  horas_extras decimal(4,2) DEFAULT 0,
  tipo text NOT NULL DEFAULT 'normal' CHECK (tipo IN ('normal','falta','falta_justificada','feriado','folga')),
  justificativa text,
  ajustado_por uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, funcionario_id, data)
);

CREATE TABLE IF NOT EXISTS public.folhas_pagamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  funcionario_id uuid REFERENCES public.funcionarios(id) ON DELETE CASCADE NOT NULL,
  mes integer NOT NULL CHECK (mes BETWEEN 1 AND 12),
  ano integer NOT NULL,
  salario_base integer NOT NULL, -- Centavos
  horas_trabalhadas decimal(6,2),
  horas_extras decimal(6,2) DEFAULT 0,
  valor_horas_extras integer DEFAULT 0,
  adicional_noturno integer DEFAULT 0,
  comissoes integer DEFAULT 0,
  outros_proventos integer DEFAULT 0,
  total_proventos integer NOT NULL,
  inss integer DEFAULT 0,
  irrf integer DEFAULT 0,
  vale_transporte integer DEFAULT 0,
  vale_refeicao integer DEFAULT 0,
  outras_deducoes integer DEFAULT 0,
  total_deducoes integer NOT NULL,
  salario_liquido integer NOT NULL,
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','aprovada','paga','cancelada')),
  aprovado_por uuid REFERENCES auth.users(id),
  pago_em date,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, funcionario_id, mes, ano)
);

CREATE TABLE IF NOT EXISTS public.itens_folha_pagamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  folha_id uuid REFERENCES public.folhas_pagamento(id) ON DELETE CASCADE NOT NULL,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('provento','deducao')),
  descricao text NOT NULL,
  referencia text,
  valor integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. BOLETOS ASAAS
CREATE TABLE IF NOT EXISTS public.boletos_crediario (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  venda_id uuid REFERENCES public.vendas(id) ON DELETE SET NULL,
  cliente_id uuid REFERENCES public.clientes(id) NOT NULL,
  asaas_charge_id text,
  asaas_customer_id text,
  numero_parcela integer NOT NULL DEFAULT 1,
  total_parcelas integer NOT NULL DEFAULT 1,
  valor integer NOT NULL,
  vencimento date NOT NULL,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','enviado','pago','vencido','cancelado')),
  url_boleto text,
  url_pix text,
  linha_digitavel text,
  qrcode_pix text,
  enviado_wpp_em timestamptz,
  alerta_3dias_enviado boolean DEFAULT false,
  alerta_1dia_enviado boolean DEFAULT false,
  pago_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. PORTAL DO CONTADOR E ALERTAS FISCAIS
CREATE TABLE IF NOT EXISTS public.portal_contador_acessos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  nome_contador text NOT NULL,
  email_contador text NOT NULL,
  cpf_contador text,
  ativo boolean NOT NULL DEFAULT true,
  ultimo_acesso timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.alertas_fiscais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('das_simples','iss','icms','irpj','csll','pis_cofins','fgts','inss','alvara','certificado_digital','outros')),
  descricao text NOT NULL,
  vencimento date NOT NULL,
  valor_estimado integer,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','pago','atrasado','nao_aplicavel')),
  recorrente boolean DEFAULT true,
  dia_vencimento integer,
  alertar_dias_antes integer DEFAULT 7,
  ultimo_alerta timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. RLS E SEGURANÇA
DO $$ 
DECLARE 
    tbl text;
BEGIN
    FOR tbl IN (SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('funcionarios','funcionario_documentos','funcionario_ferias','funcionario_advertencias','registros_ponto','folhas_pagamento','itens_folha_pagamento','boletos_crediario','portal_contador_acessos','alertas_fiscais')) 
    LOOP
        EXECUTE 'ALTER TABLE public.' || tbl || ' ENABLE ROW LEVEL SECURITY;';
        EXECUTE 'GRANT ALL ON public.' || tbl || ' TO service_role;';
        EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.' || tbl || ' TO authenticated;';
        EXECUTE 'CREATE POLICY "isolamento_tenant" ON public.' || tbl || ' FOR ALL USING (tenant_id = my_tenant_id());';
    END LOOP;
END $$;

-- Política de Contador
CREATE POLICY "contador_acesso_folha" ON public.folhas_pagamento FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.portal_contador_acessos pca WHERE pca.user_id = auth.uid() AND pca.tenant_id = public.folhas_pagamento.tenant_id AND pca.ativo = true)
);

-- Triggers de Updated At
CREATE TRIGGER tr_funcionarios_upd BEFORE UPDATE ON public.funcionarios FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER tr_boletos_upd BEFORE UPDATE ON public.boletos_crediario FOR EACH ROW EXECUTE FUNCTION set_updated_at();
