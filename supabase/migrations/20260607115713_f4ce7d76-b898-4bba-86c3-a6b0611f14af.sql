-- CATEGORIAS
CREATE TABLE IF NOT EXISTS public.categorias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  nome text NOT NULL,
  ativa boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- PRODUTOS
CREATE TABLE IF NOT EXISTS public.produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  categoria_id uuid REFERENCES public.categorias(id) ON DELETE SET NULL,
  nome text NOT NULL,
  descricao text,
  sku text,
  ean text,
  preco_custo integer DEFAULT 0,
  preco_venda integer DEFAULT 0,
  ncm text,
  ativo boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- VARIANTES (Grade)
CREATE TABLE IF NOT EXISTS public.produto_variantes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  produto_id uuid REFERENCES public.produtos(id) ON DELETE CASCADE NOT NULL,
  nome text NOT NULL, -- Ex: "P / Azul"
  cor text,
  tamanho text,
  estoque integer DEFAULT 0,
  estoque_minimo integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- CLIENTES
CREATE TABLE IF NOT EXISTS public.clientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  nome text NOT NULL,
  documento text,
  email text,
  whatsapp text,
  data_nascimento date,
  endereco jsonb,
  total_compras integer DEFAULT 0,
  ticket_medio integer DEFAULT 0,
  ultima_compra timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- CAIXA
CREATE TABLE IF NOT EXISTS public.caixa_sessoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  loja_id uuid REFERENCES public.lojas(id) ON DELETE CASCADE NOT NULL,
  usuario_id uuid REFERENCES auth.users(id) NOT NULL,
  saldo_inicial integer NOT NULL DEFAULT 0,
  saldo_final integer,
  aberto_em timestamptz NOT NULL DEFAULT now(),
  fechado_em timestamptz,
  status text NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto','fechado')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.caixa_movimentacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  loja_id uuid REFERENCES public.lojas(id) ON DELETE CASCADE NOT NULL,
  sessao_id uuid REFERENCES public.caixa_sessoes(id) ON DELETE CASCADE NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('entrada','saida','sangria','suprimento','venda')),
  valor integer NOT NULL,
  descricao text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- VENDAS
CREATE TABLE IF NOT EXISTS public.vendas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  loja_id uuid REFERENCES public.lojas(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  vendedor_id uuid REFERENCES auth.users(id) NOT NULL,
  sessao_id uuid REFERENCES public.caixa_sessoes(id) ON DELETE SET NULL,
  subtotal integer NOT NULL DEFAULT 0,
  desconto integer NOT NULL DEFAULT 0,
  total integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'finalizada' CHECK (status IN ('pendente','finalizada','cancelada')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.itens_venda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  venda_id uuid REFERENCES public.vendas(id) ON DELETE CASCADE NOT NULL,
  produto_id uuid REFERENCES public.produtos(id) ON DELETE CASCADE NOT NULL,
  variante_id uuid REFERENCES public.produto_variantes(id) ON DELETE CASCADE NOT NULL,
  quantidade integer NOT NULL DEFAULT 1,
  preco_unitario integer NOT NULL,
  subtotal integer NOT NULL,
  desconto integer DEFAULT 0,
  total integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pagamentos_venda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  venda_id uuid REFERENCES public.vendas(id) ON DELETE CASCADE NOT NULL,
  forma_pagamento text NOT NULL,
  valor integer NOT NULL,
  parcelas integer DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ESTOQUE
CREATE TABLE IF NOT EXISTS public.movimentacoes_estoque (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  loja_id uuid REFERENCES public.lojas(id) ON DELETE CASCADE NOT NULL,
  variante_id uuid REFERENCES public.produto_variantes(id) ON DELETE CASCADE NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('entrada','saida','ajuste','inventario')),
  quantidade integer NOT NULL,
  motivo text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- FINANCEIRO
CREATE TABLE IF NOT EXISTS public.lancamentos_financeiros (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('receita','despesa')),
  valor integer NOT NULL,
  descricao text,
  categoria text,
  data_vencimento date,
  data_pagamento timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.comissoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  vendedor_id uuid REFERENCES auth.users(id) NOT NULL,
  venda_id uuid REFERENCES public.vendas(id) ON DELETE CASCADE NOT NULL,
  valor integer NOT NULL,
  status text DEFAULT 'pendente' CHECK (status IN ('pendente','pago')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.metas_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  loja_id uuid REFERENCES public.lojas(id) ON DELETE CASCADE NOT NULL,
  mes integer NOT NULL,
  ano integer NOT NULL,
  valor_meta integer NOT NULL,
  valor_realizado integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS E GRANTS
DO $$ 
DECLARE 
    tbl text;
BEGIN
    FOR tbl IN (SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('categorias','produtos','produto_variantes','clientes','caixa_sessoes','caixa_movimentacoes','vendas','itens_venda','pagamentos_venda','movimentacoes_estoque','lancamentos_financeiros','comissoes','metas_config')) 
    LOOP
        EXECUTE 'ALTER TABLE public.' || tbl || ' ENABLE ROW LEVEL SECURITY;';
        EXECUTE 'GRANT ALL ON public.' || tbl || ' TO service_role;';
        EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.' || tbl || ' TO authenticated;';
        EXECUTE 'CREATE POLICY "isolamento_tenant" ON public.' || tbl || ' FOR ALL USING (tenant_id = my_tenant_id());';
    END LOOP;
END $$;
