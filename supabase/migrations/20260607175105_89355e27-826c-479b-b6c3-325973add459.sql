
-- 1) system_settings: remove service role key value, enable RLS, restrict to superadmins
DELETE FROM public.system_settings WHERE key IN ('service_role_key');
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Superadmins manage system settings" ON public.system_settings;
CREATE POLICY "Superadmins manage system settings"
  ON public.system_settings FOR ALL
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

-- 2) CRM tables: replace unscoped lojas subquery with my_tenant_id()
DROP POLICY IF EXISTS "Users can manage opportunities for their tenant" ON public.crm_oportunidades;
CREATE POLICY "Tenant manage opportunities" ON public.crm_oportunidades
  FOR ALL USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

DROP POLICY IF EXISTS "Users can manage funnel steps for their tenant" ON public.crm_funil_etapas;
CREATE POLICY "Tenant manage funnel steps" ON public.crm_funil_etapas
  FOR ALL USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

DROP POLICY IF EXISTS "Users can manage interactions for their tenant" ON public.interacoes_cliente;
-- isolamento_tenant policy already correct; nothing else needed

-- 3) encomendas: drop permissive true policy
DROP POLICY IF EXISTS "Users can manage orders" ON public.encomendas;

-- 4) estoque_movimentacoes: scope via lojas
DROP POLICY IF EXISTS "Users can manage stock movements" ON public.estoque_movimentacoes;
CREATE POLICY "Tenant manage stock movements" ON public.estoque_movimentacoes
  FOR ALL USING (
    loja_origem_id IN (SELECT id FROM public.lojas WHERE tenant_id = public.my_tenant_id())
    OR loja_destino_id IN (SELECT id FROM public.lojas WHERE tenant_id = public.my_tenant_id())
  )
  WITH CHECK (
    loja_origem_id IN (SELECT id FROM public.lojas WHERE tenant_id = public.my_tenant_id())
    OR loja_destino_id IN (SELECT id FROM public.lojas WHERE tenant_id = public.my_tenant_id())
  );

-- 5) malinha_itens: scope via malinhas.tenant_id
DROP POLICY IF EXISTS "Users can manage malinha items of their tenant" ON public.malinha_itens;
CREATE POLICY "Tenant manage malinha items" ON public.malinha_itens
  FOR ALL USING (malinha_id IN (SELECT id FROM public.malinhas WHERE tenant_id = public.my_tenant_id()))
  WITH CHECK (malinha_id IN (SELECT id FROM public.malinhas WHERE tenant_id = public.my_tenant_id()));

-- 6) configuracoes_fidelidade: scope via lojas (loja_id may be NULL for global config — restrict to tenant lojas; NULL global rows visible to none for safety)
DROP POLICY IF EXISTS "Allow authenticated manage configurations" ON public.configuracoes_fidelidade;
CREATE POLICY "Tenant manage loyalty config" ON public.configuracoes_fidelidade
  FOR ALL USING (loja_id IN (SELECT id FROM public.lojas WHERE tenant_id = public.my_tenant_id()))
  WITH CHECK (loja_id IN (SELECT id FROM public.lojas WHERE tenant_id = public.my_tenant_id()));

-- 7) configuracoes_nps: direct tenant scope
DROP POLICY IF EXISTS "Admin manage config nps" ON public.configuracoes_nps;
CREATE POLICY "Tenant manage nps config" ON public.configuracoes_nps
  FOR ALL USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- 8) crediario_parcelas: scope via cliente.tenant_id
DROP POLICY IF EXISTS "Usuários autenticados podem gerenciar parcelas" ON public.crediario_parcelas;
CREATE POLICY "Tenant manage crediario parcelas" ON public.crediario_parcelas
  FOR ALL USING (cliente_id IN (SELECT id FROM public.clientes WHERE tenant_id = public.my_tenant_id()))
  WITH CHECK (cliente_id IN (SELECT id FROM public.clientes WHERE tenant_id = public.my_tenant_id()));

-- 9) extrato_fidelidade: scope via cliente
DROP POLICY IF EXISTS "Allow authenticated manage statement" ON public.extrato_fidelidade;
CREATE POLICY "Tenant manage loyalty statement" ON public.extrato_fidelidade
  FOR ALL USING (cliente_id IN (SELECT id FROM public.clientes WHERE tenant_id = public.my_tenant_id()))
  WITH CHECK (cliente_id IN (SELECT id FROM public.clientes WHERE tenant_id = public.my_tenant_id()));

-- 10) fotos_produto: scope via produto
DROP POLICY IF EXISTS "Users can manage product photos" ON public.fotos_produto;
CREATE POLICY "Tenant manage product photos" ON public.fotos_produto
  FOR ALL USING (produto_id IN (SELECT id FROM public.produtos WHERE tenant_id = public.my_tenant_id()))
  WITH CHECK (produto_id IN (SELECT id FROM public.produtos WHERE tenant_id = public.my_tenant_id()));

-- 11) variantes_produto: scope via produto
DROP POLICY IF EXISTS "Users can manage variants" ON public.variantes_produto;
CREATE POLICY "Tenant manage product variants" ON public.variantes_produto
  FOR ALL USING (produto_id IN (SELECT id FROM public.produtos WHERE tenant_id = public.my_tenant_id()))
  WITH CHECK (produto_id IN (SELECT id FROM public.produtos WHERE tenant_id = public.my_tenant_id()));

-- 12) itens_encomenda: scope via encomenda
DROP POLICY IF EXISTS "Users can manage order items" ON public.itens_encomenda;
CREATE POLICY "Tenant manage order items" ON public.itens_encomenda
  FOR ALL USING (encomenda_id IN (SELECT id FROM public.encomendas WHERE tenant_id = public.my_tenant_id()))
  WITH CHECK (encomenda_id IN (SELECT id FROM public.encomendas WHERE tenant_id = public.my_tenant_id()));

-- 13) Migrations storage bucket: scope by tenant folder prefix
DROP POLICY IF EXISTS "Users can upload migration files" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own migration files" ON storage.objects;

CREATE POLICY "Tenant upload migration files" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'migrations'
    AND (storage.foldername(name))[1] IN (
      SELECT tenant_id::text FROM public.tenant_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Tenant read migration files" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'migrations'
    AND (storage.foldername(name))[1] IN (
      SELECT tenant_id::text FROM public.tenant_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Tenant delete migration files" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'migrations'
    AND (storage.foldername(name))[1] IN (
      SELECT tenant_id::text FROM public.tenant_members WHERE user_id = auth.uid()
    )
  );
