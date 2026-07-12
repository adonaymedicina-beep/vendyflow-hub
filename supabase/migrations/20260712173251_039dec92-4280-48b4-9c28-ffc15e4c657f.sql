-- Índices de performance. Migrations rodam em transação → sem CONCURRENTLY.
-- Todos com IF NOT EXISTS: seguros para reexecutar.

CREATE INDEX IF NOT EXISTS idx_pagamentos_venda_tenant_venda
  ON public.pagamentos_venda (tenant_id, venda_id);

CREATE INDEX IF NOT EXISTS idx_credito_movimentos_tenant_cliente
  ON public.credito_movimentos (tenant_id, cliente_id);

CREATE INDEX IF NOT EXISTS idx_credito_movimentos_tenant_venda
  ON public.credito_movimentos (tenant_id, venda_id);

CREATE INDEX IF NOT EXISTS idx_fidelidade_movimentos_tenant_cliente
  ON public.fidelidade_movimentos (tenant_id, cliente_id);

CREATE INDEX IF NOT EXISTS idx_funcionarios_tenant
  ON public.funcionarios (tenant_id);

-- Substitui o pedido para `contas_receber` (tabela não existe; foi unificada
-- em crediario_parcelas + lancamentos_financeiros). A tela Recebimentos filtra
-- por tenant + status + vencimento.
CREATE INDEX IF NOT EXISTS idx_crediario_parcelas_tenant_status_venc
  ON public.crediario_parcelas (tenant_id, status, data_vencimento);

-- Histórico do produto: últimas movimentações por variante.
CREATE INDEX IF NOT EXISTS idx_mov_estoque_variante_created
  ON public.movimentacoes_estoque (variante_id, created_at DESC);

-- Clientes: btree simples por tenant (já havia um composto com score_rfv, mas
-- listagens simples se beneficiam de um índice leve).
CREATE INDEX IF NOT EXISTS idx_clientes_tenant
  ON public.clientes (tenant_id);

-- pg_trgm já está habilitado no projeto. Faltava documento (CPF/CNPJ).
CREATE INDEX IF NOT EXISTS idx_clientes_documento_trgm
  ON public.clientes USING gin (documento gin_trgm_ops);
