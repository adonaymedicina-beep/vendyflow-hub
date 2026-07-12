
-- ==========================================================================
-- P0 #1 — tenants: restringir UPDATE a admin do tenant (ou superadmin)
-- ==========================================================================
DROP POLICY IF EXISTS "tenants_update_own" ON public.tenants;
CREATE POLICY "tenants_update_own" ON public.tenants
  FOR UPDATE
  USING ((id = public.my_tenant_id() AND public.my_role() = 'admin') OR public.is_superadmin())
  WITH CHECK ((id = public.my_tenant_id() AND public.my_role() = 'admin') OR public.is_superadmin());

-- ==========================================================================
-- P1 #4 — user_discount_limits: split SELECT (todos) / write (admin,gerente)
-- ==========================================================================
DROP POLICY IF EXISTS "isolamento_tenant" ON public.user_discount_limits;

CREATE POLICY "user_discount_limits_select_tenant" ON public.user_discount_limits
  FOR SELECT
  USING (tenant_id = public.my_tenant_id());

CREATE POLICY "user_discount_limits_write_admin_gerente" ON public.user_discount_limits
  FOR INSERT
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

CREATE POLICY "user_discount_limits_update_admin_gerente" ON public.user_discount_limits
  FOR UPDATE
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'))
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

CREATE POLICY "user_discount_limits_delete_admin_gerente" ON public.user_discount_limits
  FOR DELETE
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

-- ==========================================================================
-- P1 #4 — role_discount_limits: idem
-- ==========================================================================
DROP POLICY IF EXISTS "isolamento_tenant" ON public.role_discount_limits;

CREATE POLICY "role_discount_limits_select_tenant" ON public.role_discount_limits
  FOR SELECT
  USING (tenant_id = public.my_tenant_id());

CREATE POLICY "role_discount_limits_write_admin_gerente" ON public.role_discount_limits
  FOR INSERT
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

CREATE POLICY "role_discount_limits_update_admin_gerente" ON public.role_discount_limits
  FOR UPDATE
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'))
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

CREATE POLICY "role_discount_limits_delete_admin_gerente" ON public.role_discount_limits
  FOR DELETE
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

-- ==========================================================================
-- P1 #4 — loja_cotas_ia: só admin/gerente podem alterar cotas
-- (SELECT continua aberta para membros do tenant via política existente)
-- ==========================================================================
DROP POLICY IF EXISTS "Tenant members can update their store quotas" ON public.loja_cotas_ia;

CREATE POLICY "loja_cotas_ia_update_admin_gerente" ON public.loja_cotas_ia
  FOR UPDATE
  USING (
    tenant_id IN (
      SELECT tm.tenant_id FROM public.tenant_members tm
      WHERE tm.user_id = auth.uid()
    )
    AND public.my_role() IN ('admin','gerente')
  )
  WITH CHECK (
    tenant_id IN (
      SELECT tm.tenant_id FROM public.tenant_members tm
      WHERE tm.user_id = auth.uid()
    )
    AND public.my_role() IN ('admin','gerente')
  );

-- ==========================================================================
-- P1 #4 — maquininhas_taxas: split SELECT (todos) / write (admin,gerente)
-- ==========================================================================
DROP POLICY IF EXISTS "isolamento_tenant" ON public.maquininhas_taxas;

CREATE POLICY "maquininhas_taxas_select_tenant" ON public.maquininhas_taxas
  FOR SELECT
  USING (tenant_id = public.my_tenant_id());

CREATE POLICY "maquininhas_taxas_write_admin_gerente" ON public.maquininhas_taxas
  FOR INSERT
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

CREATE POLICY "maquininhas_taxas_update_admin_gerente" ON public.maquininhas_taxas
  FOR UPDATE
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'))
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

CREATE POLICY "maquininhas_taxas_delete_admin_gerente" ON public.maquininhas_taxas
  FOR DELETE
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));
