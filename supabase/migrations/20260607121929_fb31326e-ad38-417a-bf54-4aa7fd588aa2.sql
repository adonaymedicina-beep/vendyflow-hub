-- 1. LOGS DE WHATSAPP (AUDITORIA)
CREATE TABLE IF NOT EXISTS public.zapi_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('sent','received','error')),
  telefone text NOT NULL,
  mensagem text,
  external_id text, -- ID da Z-API
  status text,
  erro_msg text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. FILA DE DISPARO (AUTOMAÇÃO)
CREATE TABLE IF NOT EXISTS public.fila_mensagens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE CASCADE,
  telefone text NOT NULL,
  mensagem text NOT NULL,
  prioridade integer DEFAULT 1,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','processando','enviado','erro')),
  tentativas integer DEFAULT 0,
  agendado_para timestamptz NOT NULL DEFAULT now(),
  enviado_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. GATILHO AUTOMÁTICO DE ANIVERSÁRIO
CREATE OR REPLACE FUNCTION public.fn_processar_aniversariantes_dia()
RETURNS void AS $$
DECLARE
  _cliente record;
  _config record;
BEGIN
  -- Este job deve ser chamado via Cron uma vez por dia
  FOR _cliente IN 
    SELECT id, tenant_id, nome, whatsapp FROM public.clientes 
    WHERE EXTRACT(DAY FROM data_nascimento) = EXTRACT(DAY FROM now())
    AND EXTRACT(MONTH FROM data_nascimento) = EXTRACT(MONTH FROM now())
    AND ativo = true
  LOOP
    -- Verificar se existe automação de aniversário ativa para este tenant
    SELECT * INTO _config FROM public.automacoes 
    WHERE tenant_id = _cliente.tenant_id AND gatilho = 'aniversario' AND ativa = true LIMIT 1;

    IF FOUND THEN
      INSERT INTO public.fila_mensagens (tenant_id, cliente_id, telefone, mensagem, agendado_para)
      VALUES (_cliente.tenant_id, _cliente.id, _cliente.whatsapp, 
              REPLACE(_config.mensagem, '{nome}', _cliente.nome), now());
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. RPC PARA DISPARAR CAMPANHA SEGMENTADA
CREATE OR REPLACE FUNCTION public.disparar_campanha(_tenant_id uuid, _segmento text, _mensagem text)
RETURNS jsonb AS $$
DECLARE
  _count integer := 0;
BEGIN
  -- Segmentação Básica
  INSERT INTO public.fila_mensagens (tenant_id, cliente_id, telefone, mensagem)
  SELECT 
    _tenant_id, 
    id, 
    whatsapp, 
    REPLACE(_mensagem, '{nome}', nome)
  FROM public.clientes
  WHERE tenant_id = _tenant_id 
  AND ativo = true
  AND (
    (_segmento = 'todos') OR
    (_segmento = 'vip' AND score >= 80) OR
    (_segmento = 'inativos' AND ultima_compra < (now() - interval '60 days'))
  );

  GET DIAGNOSTICS _count = ROW_COUNT;

  RETURN jsonb_build_object('ok', true, 'mensagens_agendadas', _count);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. RLS E GRANTS
ALTER TABLE public.zapi_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fila_mensagens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "isolamento_tenant_zapi" ON public.zapi_logs FOR ALL USING (tenant_id = my_tenant_id());
CREATE POLICY "isolamento_tenant_fila" ON public.fila_mensagens FOR ALL USING (tenant_id = my_tenant_id());

GRANT ALL ON public.zapi_logs TO service_role;
GRANT ALL ON public.fila_mensagens TO service_role;
GRANT SELECT, INSERT ON public.zapi_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.fila_mensagens TO authenticated;
