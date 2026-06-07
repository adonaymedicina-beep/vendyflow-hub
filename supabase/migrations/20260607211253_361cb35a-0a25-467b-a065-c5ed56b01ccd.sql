
-- 1. email_logs
DROP POLICY IF EXISTS "Users can view their own email logs" ON public.email_logs;
CREATE POLICY "isolamento_tenant" ON public.email_logs
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- 2. maquininhas_taxas
DROP POLICY IF EXISTS "Users can manage their own machine rates" ON public.maquininhas_taxas;
CREATE POLICY "isolamento_tenant" ON public.maquininhas_taxas
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- 3. metas_loja
DROP POLICY IF EXISTS "Users can manage store goals" ON public.metas_loja;
CREATE POLICY "isolamento_tenant" ON public.metas_loja
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- 4. metas_vendedores
DROP POLICY IF EXISTS "Users can manage seller goals" ON public.metas_vendedores;
CREATE POLICY "isolamento_tenant" ON public.metas_vendedores
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- 5. parcelas_crediario
DROP POLICY IF EXISTS "Users can manage installments" ON public.parcelas_crediario;
CREATE POLICY "isolamento_tenant" ON public.parcelas_crediario
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- 6. configuracoes_zapi
DROP POLICY IF EXISTS "Users can manage their own Z-API config" ON public.configuracoes_zapi;
CREATE POLICY "isolamento_tenant" ON public.configuracoes_zapi
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- 7. campanhas
DROP POLICY IF EXISTS "Users can manage their own campaigns" ON public.campanhas;
CREATE POLICY "isolamento_tenant" ON public.campanhas
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- 8. automacoes_marketing
DROP POLICY IF EXISTS "Users can manage their own automations" ON public.automacoes_marketing;
CREATE POLICY "isolamento_tenant" ON public.automacoes_marketing
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- 9. logs_marketing
DROP POLICY IF EXISTS "Users can view their own logs" ON public.logs_marketing;
CREATE POLICY "isolamento_tenant" ON public.logs_marketing
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- 10. payment_events: RLS estava habilitado mas SEM política → adiciona acesso somente admin / service_role
CREATE POLICY "payment_events_read_admin" ON public.payment_events
  FOR SELECT TO authenticated
  USING (public.is_superadmin());

CREATE POLICY "payment_events_insert_service" ON public.payment_events
  FOR INSERT TO service_role
  WITH CHECK (true);
