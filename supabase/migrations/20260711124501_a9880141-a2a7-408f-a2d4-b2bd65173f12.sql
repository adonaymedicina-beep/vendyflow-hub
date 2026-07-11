-- RBAC hardening: substituir isolamento_tenant genérico por policies com papel
-- em tabelas sensíveis (RH, financeiro consolidado, subscriptions).

-- ============ RH: read admin+gerente, write admin ============
DROP POLICY IF EXISTS "isolamento_tenant" ON public.folhas_pagamento;
CREATE POLICY folhas_pagamento_read ON public.folhas_pagamento FOR SELECT
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));
CREATE POLICY folhas_pagamento_write ON public.folhas_pagamento FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin')
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin');

DROP POLICY IF EXISTS "isolamento_tenant" ON public.itens_folha_pagamento;
CREATE POLICY itens_folha_read ON public.itens_folha_pagamento FOR SELECT
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));
CREATE POLICY itens_folha_write ON public.itens_folha_pagamento FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin')
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin');

DROP POLICY IF EXISTS "isolamento_tenant" ON public.funcionarios;
CREATE POLICY funcionarios_read ON public.funcionarios FOR SELECT
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));
CREATE POLICY funcionarios_write ON public.funcionarios FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin')
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin');

DROP POLICY IF EXISTS "isolamento_tenant" ON public.funcionario_documentos;
CREATE POLICY funcionario_documentos_read ON public.funcionario_documentos FOR SELECT
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));
CREATE POLICY funcionario_documentos_write ON public.funcionario_documentos FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin')
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin');

DROP POLICY IF EXISTS "isolamento_tenant" ON public.funcionario_advertencias;
CREATE POLICY funcionario_advertencias_read ON public.funcionario_advertencias FOR SELECT
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));
CREATE POLICY funcionario_advertencias_write ON public.funcionario_advertencias FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin')
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin');

DROP POLICY IF EXISTS "isolamento_tenant" ON public.funcionario_ferias;
CREATE POLICY funcionario_ferias_read ON public.funcionario_ferias FOR SELECT
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));
CREATE POLICY funcionario_ferias_write ON public.funcionario_ferias FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin')
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin');

DROP POLICY IF EXISTS "isolamento_tenant" ON public.registros_ponto;
CREATE POLICY registros_ponto_rw ON public.registros_ponto FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'))
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

-- ============ FINANCEIRO consolidado: admin+gerente rw ============
DROP POLICY IF EXISTS "isolamento_tenant" ON public.lancamentos_financeiros;
CREATE POLICY lancamentos_financeiros_rw ON public.lancamentos_financeiros FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'))
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

DROP POLICY IF EXISTS "isolamento_tenant" ON public.comissoes;
CREATE POLICY comissoes_rw ON public.comissoes FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'))
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

DROP POLICY IF EXISTS "Tenant management" ON public.custos;
DROP POLICY IF EXISTS "isolamento_tenant" ON public.custos;
CREATE POLICY custos_rw ON public.custos FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'))
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() IN ('admin','gerente'));

-- ============ SUBSCRIPTIONS: admin-only ============
DROP POLICY IF EXISTS "subs_isolation" ON public.subscriptions;
CREATE POLICY subscriptions_admin ON public.subscriptions FOR ALL
  USING (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin')
  WITH CHECK (tenant_id = public.my_tenant_id() AND public.my_role() = 'admin');
