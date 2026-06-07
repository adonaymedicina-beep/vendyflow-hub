-- Helper function to check if the current user is an accountant for the current tenant
CREATE OR REPLACE FUNCTION public.is_contador()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_members
    WHERE user_id = auth.uid() 
    AND tenant_id = public.my_tenant_id() 
    AND role = 'contador'
  );
$$;

-- Ensure RLS on key tables allows accountants to read
DO $$ 
DECLARE 
    t text;
    tables_to_update text[] := ARRAY['vendas', 'folhas_pagamento', 'lancamentos_financeiros', 'funcionarios', 'alertas_fiscais', 'categorias', 'itens_venda', 'lojas', 'produtos'];
BEGIN 
    FOREACH t IN ARRAY tables_to_update LOOP
        -- Remove any existing accountant read policy to avoid duplicates
        EXECUTE format('DROP POLICY IF EXISTS "Accountants can view %I" ON public.%I', t, t);
        
        -- Create the new read-only policy
        EXECUTE format('CREATE POLICY "Accountants can view %I" ON public.%I FOR SELECT USING (is_contador())', t, t);
    END LOOP;
END $$;

-- Audit log for accountant access
CREATE TABLE IF NOT EXISTS public.portal_contador_acessos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    ip_address TEXT,
    user_agent TEXT,
    accessed_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

GRANT SELECT, INSERT ON public.portal_contador_acessos TO authenticated;
GRANT ALL ON public.portal_contador_acessos TO service_role;

ALTER TABLE public.portal_contador_acessos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own tenant access logs" 
ON public.portal_contador_acessos FOR SELECT 
USING (tenant_id = public.my_tenant_id());

CREATE POLICY "System can insert access logs" 
ON public.portal_contador_acessos FOR INSERT 
WITH CHECK (true);
