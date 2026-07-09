
CREATE TABLE IF NOT EXISTS public.lubot_mensagens_recebidas (
  provider_message_id text PRIMARY KEY,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.lubot_mensagens_recebidas TO service_role;
ALTER TABLE public.lubot_mensagens_recebidas ENABLE ROW LEVEL SECURITY;
