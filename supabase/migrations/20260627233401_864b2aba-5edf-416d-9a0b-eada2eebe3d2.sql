CREATE TABLE IF NOT EXISTS public.admin_broadcast_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL,
  segmento JSONB NOT NULL,
  canal TEXT NOT NULL CHECK (canal IN ('whatsapp','email','ambos')),
  mensagem TEXT NOT NULL,
  assunto_email TEXT,
  total_destinatarios INT NOT NULL DEFAULT 0,
  enviados INT NOT NULL DEFAULT 0,
  falhas INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','enviando','concluido','agendado','erro')),
  agendado_para TIMESTAMPTZ,
  iniciado_em TIMESTAMPTZ,
  concluido_em TIMESTAMPTZ,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE ON public.admin_broadcast_log TO authenticated;
GRANT ALL ON public.admin_broadcast_log TO service_role;

ALTER TABLE public.admin_broadcast_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins manage broadcast log" ON public.admin_broadcast_log
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = auth.uid()));

CREATE INDEX IF NOT EXISTS admin_broadcast_log_criado_idx ON public.admin_broadcast_log(criado_em DESC);