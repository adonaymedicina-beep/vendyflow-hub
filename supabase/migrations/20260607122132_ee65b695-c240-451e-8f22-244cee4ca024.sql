-- 1. CONFIGURAÇÃO DO BOT
CREATE TABLE IF NOT EXISTS public.lubot_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE UNIQUE NOT NULL,
  ativo boolean DEFAULT false,
  nome_bot text DEFAULT 'Lu',
  tom text DEFAULT 'amigável' CHECK (tom IN ('amigável', 'profissional', 'descontraído')),
  instrucoes_extras text,
  horario_inicio time DEFAULT '08:00',
  horario_fim time DEFAULT '18:00',
  mensagem_ausencia text DEFAULT 'Olá! No momento estamos fora do nosso horário de atendimento, mas deixei sua mensagem anotada e em breve falaremos com você! 😊',
  produtos_destaque uuid[], -- IDs de produtos prioritários
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. CONVERSAS WHATSAPP
CREATE TABLE IF NOT EXISTS public.lubot_conversas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  telefone text NOT NULL,
  nome_contato text,
  status text DEFAULT 'ativa' CHECK (status IN ('ativa', 'encerrada', 'humano')),
  ultima_mensagem_em timestamptz DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, telefone)
);

-- 3. MENSAGENS DO CHAT
CREATE TABLE IF NOT EXISTS public.lubot_mensagens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  conversa_id uuid REFERENCES public.lubot_conversas(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. FUNIL DE LEADS (CRM IA)
CREATE TABLE IF NOT EXISTS public.funil_etapas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  nome text NOT NULL,
  ordem integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.funil_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
  etapa_id uuid REFERENCES public.funil_etapas(id) ON DELETE SET NULL,
  produto_interesse_id uuid REFERENCES public.produtos(id),
  valor_estimado integer,
  origem text DEFAULT 'whatsapp',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. ENCOMENDAS (PDV IA)
CREATE TABLE IF NOT EXISTS public.encomendas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
  status text DEFAULT 'pendente' CHECK (status IN ('pendente', 'confirmada', 'cancelada', 'entregue')),
  detalhes jsonb,
  total_estimado integer,
  prazo_entrega timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS E GRANTS
DO $$ 
DECLARE 
    tbl text;
BEGIN
    FOR tbl IN (SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('lubot_config','lubot_conversas','lubot_mensagens','funil_etapas','funil_leads','encomendas')) 
    LOOP
        EXECUTE 'ALTER TABLE public.' || tbl || ' ENABLE ROW LEVEL SECURITY;';
        EXECUTE 'GRANT ALL ON public.' || tbl || ' TO service_role;';
        EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.' || tbl || ' TO authenticated;';
        EXECUTE 'CREATE POLICY "isolamento_tenant" ON public.' || tbl || ' FOR ALL USING (tenant_id = my_tenant_id());';
    END LOOP;
END $$;

-- TRIGGER PARA UPDATED_AT
CREATE TRIGGER tr_lubot_config_updated_at BEFORE UPDATE ON public.lubot_config FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER tr_funil_leads_updated_at BEFORE UPDATE ON public.funil_leads FOR EACH ROW EXECUTE FUNCTION set_updated_at();
