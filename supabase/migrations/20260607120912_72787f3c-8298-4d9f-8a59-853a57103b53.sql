-- FIDELIDADE CONFIG
CREATE TABLE IF NOT EXISTS public.fidelidade_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  ativa boolean DEFAULT false,
  tipo text NOT NULL CHECK (tipo IN ('pontos','cashback')),
  valor_por_real decimal(10,2) DEFAULT 1.0, -- 1 ponto por real ou % de cashback
  validade_dias integer DEFAULT 365,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- CRÉDITO CLIENTE (CARTEIRA)
CREATE TABLE IF NOT EXISTS public.credito_cliente (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
  saldo integer DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, cliente_id)
);

CREATE TABLE IF NOT EXISTS public.credito_movimentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
  venda_id uuid REFERENCES public.vendas(id),
  tipo text NOT NULL CHECK (tipo IN ('entrada','saida')),
  valor integer NOT NULL,
  motivo text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- NPS
CREATE TABLE IF NOT EXISTS public.nps_respostas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  venda_id uuid REFERENCES public.vendas(id) ON DELETE SET NULL,
  nota integer NOT NULL CHECK (nota BETWEEN 0 AND 10),
  comentario text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- AUTOMAÇÕES E CAMPANHAS
CREATE TABLE IF NOT EXISTS public.automacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  nome text NOT NULL,
  gatilho text NOT NULL, -- 'pos_venda', 'aniversario', 'inatividade'
  mensagem text NOT NULL,
  ativa boolean DEFAULT true,
  delay_dias integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
DO $$ 
DECLARE 
    tbl text;
BEGIN
    FOR tbl IN (SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('fidelidade_config','credito_cliente','credito_movimentos','nps_respostas','automacoes')) 
    LOOP
        EXECUTE 'ALTER TABLE public.' || tbl || ' ENABLE ROW LEVEL SECURITY;';
        EXECUTE 'GRANT ALL ON public.' || tbl || ' TO service_role;';
        EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.' || tbl || ' TO authenticated;';
        EXECUTE 'CREATE POLICY "isolamento_tenant" ON public.' || tbl || ' FOR ALL USING (tenant_id = my_tenant_id());';
    END LOOP;
END $$;
