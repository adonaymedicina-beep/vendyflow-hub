-- 1) Drop policies legadas is_contador()
DROP POLICY IF EXISTS "Accountants can view alertas_fiscais" ON public.alertas_fiscais;
DROP POLICY IF EXISTS "Accountants can view categorias" ON public.categorias;
DROP POLICY IF EXISTS "Contadores podem ler clientes" ON public.clientes;
DROP POLICY IF EXISTS "Contadores podem ler estoque" ON public.estoque_movimentacoes;
DROP POLICY IF EXISTS "Accountants can view folhas_pagamento" ON public.folhas_pagamento;
DROP POLICY IF EXISTS "Accountants can view funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Accountants can view itens_venda" ON public.itens_venda;
DROP POLICY IF EXISTS "Accountants can view lancamentos_financeiros" ON public.lancamentos_financeiros;
DROP POLICY IF EXISTS "Contadores podem ler financeiro" ON public.lancamentos_financeiros;
DROP POLICY IF EXISTS "Accountants can view lojas" ON public.lojas;
DROP POLICY IF EXISTS "Contadores podem ler lojas" ON public.lojas;
DROP POLICY IF EXISTS "Accountants can view produtos" ON public.produtos;
DROP POLICY IF EXISTS "Contadores podem ler produtos" ON public.produtos;
DROP POLICY IF EXISTS "Accountants can view vendas" ON public.vendas;
DROP POLICY IF EXISTS "Contadores podem ler vendas" ON public.vendas;

-- 2) Policies novas com filtro por tenant via portal_contador_acessos
CREATE POLICY "contador_acesso_vendas" ON public.vendas
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.portal_contador_acessos pca
    WHERE pca.user_id = auth.uid()
      AND pca.tenant_id = vendas.tenant_id
      AND pca.ativo = true
  ));

CREATE POLICY "contador_acesso_impostos_vencimentos" ON public.impostos_vencimentos
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.portal_contador_acessos pca
    WHERE pca.user_id = auth.uid()
      AND pca.tenant_id = impostos_vencimentos.tenant_id
      AND pca.ativo = true
  ));

CREATE POLICY "contador_acesso_tenants" ON public.tenants
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.portal_contador_acessos pca
    WHERE pca.user_id = auth.uid()
      AND pca.tenant_id = tenants.id
      AND pca.ativo = true
  ));

-- 3) Remove função morta
DROP FUNCTION IF EXISTS public.is_contador();