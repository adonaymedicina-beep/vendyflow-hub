
-- Índices de isolamento (base de toda RLS)
CREATE INDEX IF NOT EXISTS idx_vendas_tenant             ON public.vendas(tenant_id);
CREATE INDEX IF NOT EXISTS idx_itens_venda_tenant        ON public.itens_venda(tenant_id);
CREATE INDEX IF NOT EXISTS idx_prod_variantes_tenant     ON public.produto_variantes(tenant_id);
CREATE INDEX IF NOT EXISTS idx_lanc_fin_tenant           ON public.lancamentos_financeiros(tenant_id);
CREATE INDEX IF NOT EXISTS idx_caixa_mov_tenant          ON public.caixa_movimentacoes(tenant_id);
CREATE INDEX IF NOT EXISTS idx_comissoes_tenant          ON public.comissoes(tenant_id);
CREATE INDEX IF NOT EXISTS idx_cred_parcelas_tenant      ON public.crediario_parcelas(tenant_id);
CREATE INDEX IF NOT EXISTS idx_mov_estoque_tenant        ON public.movimentacoes_estoque(tenant_id);
CREATE INDEX IF NOT EXISTS idx_interacoes_tenant         ON public.interacoes_cliente(tenant_id);

-- Padrões de acesso reais (compostos)
CREATE INDEX IF NOT EXISTS idx_vendas_tenant_data        ON public.vendas(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_itens_venda_venda         ON public.itens_venda(venda_id);
CREATE INDEX IF NOT EXISTS idx_itens_venda_produto_data  ON public.itens_venda(produto_id, created_at);
CREATE INDEX IF NOT EXISTS idx_variantes_produto         ON public.produto_variantes(produto_id);
CREATE INDEX IF NOT EXISTS idx_cred_parcelas_cobranca    ON public.crediario_parcelas(tenant_id, status, data_vencimento);
CREATE INDEX IF NOT EXISTS idx_lanc_fin_tenant_data      ON public.lancamentos_financeiros(tenant_id, data_pagamento);
CREATE INDEX IF NOT EXISTS idx_caixa_mov_sessao          ON public.caixa_movimentacoes(sessao_id);
CREATE INDEX IF NOT EXISTS idx_tenant_members_user       ON public.tenant_members(user_id, ativo);

ANALYZE public.vendas;
ANALYZE public.itens_venda;
ANALYZE public.produto_variantes;
ANALYZE public.lancamentos_financeiros;
ANALYZE public.caixa_movimentacoes;
ANALYZE public.comissoes;
ANALYZE public.crediario_parcelas;
ANALYZE public.movimentacoes_estoque;
ANALYZE public.interacoes_cliente;
ANALYZE public.tenant_members;
