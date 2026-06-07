CREATE TABLE public.configuracoes_zapi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES auth.users(id),
  instance_id TEXT NOT NULL,
  token TEXT NOT NULL,
  client_token TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE public.campanhas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES auth.users(id),
  nome TEXT NOT NULL,
  mensagem_base TEXT NOT NULL,
  segmentacao TEXT NOT NULL, -- 'VIP', 'INATIVO', 'ANIVERSARIANTE', 'TODOS'
  agendado_para TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'rascunho', -- 'rascunho', 'agendado', 'processando', 'concluido', 'erro'
  usar_ia BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE public.automacoes_marketing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES auth.users(id),
  gatilho TEXT NOT NULL, -- 'pos-venda', 'aniversario-cliente', 'cliente-inativo', 'nps-detrator'
  mensagem_template TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  config JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE public.logs_marketing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES auth.users(id),
  campanha_id UUID REFERENCES public.campanhas(id),
  automacao_id UUID REFERENCES public.automacoes_marketing(id),
  cliente_id UUID,
  contato TEXT NOT NULL,
  status TEXT DEFAULT 'pendente', -- 'pendente', 'enviado', 'erro'
  erro_mensagem TEXT,
  enviado_em TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Permissions
GRANT ALL ON public.configuracoes_zapi TO authenticated;
GRANT ALL ON public.campanhas TO authenticated;
GRANT ALL ON public.automacoes_marketing TO authenticated;
GRANT ALL ON public.logs_marketing TO authenticated;

GRANT ALL ON public.configuracoes_zapi TO service_role;
GRANT ALL ON public.campanhas TO service_role;
GRANT ALL ON public.automacoes_marketing TO service_role;
GRANT ALL ON public.logs_marketing TO service_role;

ALTER TABLE public.configuracoes_zapi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campanhas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automacoes_marketing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs_marketing ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own Z-API config" ON public.configuracoes_zapi FOR ALL USING (auth.uid() = tenant_id);
CREATE POLICY "Users can manage their own campaigns" ON public.campanhas FOR ALL USING (auth.uid() = tenant_id);
CREATE POLICY "Users can manage their own automations" ON public.automacoes_marketing FOR ALL USING (auth.uid() = tenant_id);
CREATE POLICY "Users can view their own logs" ON public.logs_marketing FOR ALL USING (auth.uid() = tenant_id);