
-- ============ lu_preferencias ============
CREATE TABLE public.lu_preferencias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NULL, -- NULL = default do tenant
  modo text NOT NULL DEFAULT 'auto' CHECK (modo IN ('auto','manual')),
  widgets_ativos jsonb NOT NULL DEFAULT '[]'::jsonb,
  widgets_ocultos jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX lu_preferencias_tenant_user_uniq
  ON public.lu_preferencias (tenant_id, COALESCE(user_id, '00000000-0000-0000-0000-000000000000'::uuid));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lu_preferencias TO authenticated;
GRANT ALL ON public.lu_preferencias TO service_role;
ALTER TABLE public.lu_preferencias ENABLE ROW LEVEL SECURITY;

-- helper: usuário pertence ao tenant?
CREATE OR REPLACE FUNCTION public.lu_is_tenant_member(_tenant uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.tenant_members
    WHERE tenant_id = _tenant AND user_id = auth.uid());
$$;

-- helper: usuário é admin/dono do tenant?
CREATE OR REPLACE FUNCTION public.lu_is_tenant_admin(_tenant uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.tenant_members
    WHERE tenant_id = _tenant AND user_id = auth.uid()
      AND role IN ('owner','admin','dono'));
$$;

CREATE POLICY "lu_pref_select_own_or_default"
  ON public.lu_preferencias FOR SELECT TO authenticated
  USING (public.lu_is_tenant_member(tenant_id)
         AND (user_id = auth.uid() OR user_id IS NULL));

CREATE POLICY "lu_pref_insert_own_or_admin_default"
  ON public.lu_preferencias FOR INSERT TO authenticated
  WITH CHECK (public.lu_is_tenant_member(tenant_id)
              AND (user_id = auth.uid()
                   OR (user_id IS NULL AND public.lu_is_tenant_admin(tenant_id))));

CREATE POLICY "lu_pref_update_own_or_admin_default"
  ON public.lu_preferencias FOR UPDATE TO authenticated
  USING (public.lu_is_tenant_member(tenant_id)
         AND (user_id = auth.uid()
              OR (user_id IS NULL AND public.lu_is_tenant_admin(tenant_id))))
  WITH CHECK (public.lu_is_tenant_member(tenant_id)
              AND (user_id = auth.uid()
                   OR (user_id IS NULL AND public.lu_is_tenant_admin(tenant_id))));

CREATE POLICY "lu_pref_delete_own_or_admin_default"
  ON public.lu_preferencias FOR DELETE TO authenticated
  USING (public.lu_is_tenant_member(tenant_id)
         AND (user_id = auth.uid()
              OR (user_id IS NULL AND public.lu_is_tenant_admin(tenant_id))));

CREATE OR REPLACE FUNCTION public.lu_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER lu_preferencias_touch BEFORE UPDATE ON public.lu_preferencias
  FOR EACH ROW EXECUTE FUNCTION public.lu_touch_updated_at();

-- ============ lu_eventos_uso ============
CREATE TABLE public.lu_eventos_uso (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('pergunta','tool_call','card_clicado','card_dispensado')),
  categoria text NOT NULL,
  payload jsonb NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lu_eventos_uso_user_created_idx
  ON public.lu_eventos_uso (user_id, created_at DESC);
CREATE INDEX lu_eventos_uso_tenant_cat_idx
  ON public.lu_eventos_uso (tenant_id, categoria, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lu_eventos_uso TO authenticated;
GRANT ALL ON public.lu_eventos_uso TO service_role;
ALTER TABLE public.lu_eventos_uso ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lu_evt_select_own_tenant"
  ON public.lu_eventos_uso FOR SELECT TO authenticated
  USING (public.lu_is_tenant_member(tenant_id));

CREATE POLICY "lu_evt_insert_own"
  ON public.lu_eventos_uso FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.lu_is_tenant_member(tenant_id));
