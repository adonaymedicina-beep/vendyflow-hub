
-- admin_notas
CREATE TABLE IF NOT EXISTS public.admin_notas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  admin_user_id UUID NOT NULL,
  texto TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_notas TO authenticated;
GRANT ALL ON public.admin_notas TO service_role;
ALTER TABLE public.admin_notas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_notas_select" ON public.admin_notas FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = auth.uid()));
CREATE POLICY "admin_notas_insert" ON public.admin_notas FOR INSERT TO authenticated
  WITH CHECK (
    admin_user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = auth.uid())
  );
CREATE POLICY "admin_notas_delete" ON public.admin_notas FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = auth.uid()));

CREATE INDEX IF NOT EXISTS admin_notas_tenant_idx ON public.admin_notas(tenant_id, criado_em DESC);

-- admin_tenant_tags
CREATE TABLE IF NOT EXISTS public.admin_tenant_tags (
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, tag)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_tenant_tags TO authenticated;
GRANT ALL ON public.admin_tenant_tags TO service_role;
ALTER TABLE public.admin_tenant_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_tenant_tags_all" ON public.admin_tenant_tags FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = auth.uid()));

-- Funnel stage column on tenants metadata (settings jsonb already exists)
-- We'll use settings->>'admin_funnel_stage'

-- RPC to fetch owner emails + last sign in for a list of tenant ids
CREATE OR REPLACE FUNCTION public.admin_get_tenant_owners(p_tenant_ids UUID[])
RETURNS TABLE(tenant_id UUID, email TEXT, last_sign_in_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  RETURN QUERY
  SELECT DISTINCT ON (tm.tenant_id)
    tm.tenant_id,
    u.email::text,
    u.last_sign_in_at
  FROM public.tenant_members tm
  JOIN auth.users u ON u.id = tm.user_id
  WHERE tm.tenant_id = ANY(p_tenant_ids)
    AND tm.role IN ('owner','admin')
  ORDER BY tm.tenant_id, (tm.role = 'owner') DESC, tm.created_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_get_tenant_owners(UUID[]) TO authenticated;
