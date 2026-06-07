-- CRM
CREATE TABLE IF NOT EXISTS public.interacoes_cliente (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
  vendedor_id uuid REFERENCES auth.users(id) NOT NULL,
  tipo text NOT NULL, -- Ex: 'venda', 'atendimento', 'contato'
  detalhes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fidelidade_movimentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
  venda_id uuid REFERENCES public.vendas(id) ON DELETE SET NULL,
  pontos integer NOT NULL, -- Pode ser positivo ou negativo
  descricao text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.alertas_cliente (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
  titulo text NOT NULL,
  mensagem text,
  resolvido boolean DEFAULT false,
  resolvido_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
DO $$ 
DECLARE 
    tbl text;
BEGIN
    FOR tbl IN (SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('interacoes_cliente','fidelidade_movimentos','alertas_cliente')) 
    LOOP
        EXECUTE 'ALTER TABLE public.' || tbl || ' ENABLE ROW LEVEL SECURITY;';
        EXECUTE 'GRANT ALL ON public.' || tbl || ' TO service_role;';
        EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.' || tbl || ' TO authenticated;';
        EXECUTE 'CREATE POLICY "isolamento_tenant" ON public.' || tbl || ' FOR ALL USING (tenant_id = my_tenant_id());';
    END LOOP;
END $$;
