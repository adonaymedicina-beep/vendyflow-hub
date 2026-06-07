-- 1. TABELA DE FEEDBACK DE CANCELAMENTO / TRIAL
CREATE TABLE IF NOT EXISTS public.trial_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) NOT NULL,
  objection text NOT NULL CHECK (objection IN ('price','no_use','missing_feature','technical','found_other','other')),
  details text,
  converted boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. RPC PARA CANCELAMENTO SEGURO
CREATE OR REPLACE FUNCTION public.cancelar_assinatura(_tenant_id uuid, _user_id uuid, _motivo text, _detalhes text)
RETURNS jsonb AS $$
BEGIN
  -- 1. Registrar feedback
  INSERT INTO public.trial_feedback (tenant_id, user_id, objection, details)
  VALUES (_tenant_id, _user_id, _motivo, _detalhes);

  -- 2. Marcar tenant para cancelamento
  UPDATE public.tenants 
  SET status = 'canceling', 
      updated_at = now()
  WHERE id = _tenant_id;

  -- 3. Registrar auditoria
  INSERT INTO public.audit_logs (tenant_id, actor_user_id, action, resource, details)
  VALUES (_tenant_id, _user_id, 'solicitacao_cancelamento', 'assinatura', jsonb_build_object('motivo', _motivo));

  RETURN jsonb_build_object('ok', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. RLS
ALTER TABLE public.trial_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "isolamento_tenant_feedback" ON public.trial_feedback FOR ALL USING (tenant_id = my_tenant_id());

GRANT ALL ON public.trial_feedback TO service_role;
GRANT INSERT ON public.trial_feedback TO authenticated;
