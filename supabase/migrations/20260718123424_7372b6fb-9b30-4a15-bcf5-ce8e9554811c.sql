DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT c.relname AS tbl
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'tenant_id' AND a.attnum > 0
    WHERE n.nspname = 'public' AND c.relkind = 'r'
      AND c.relname NOT LIKE '\_deprecated\_%'
      AND NOT EXISTS (
        SELECT 1 FROM pg_index i
        WHERE i.indrelid = c.oid AND i.indkey[0] = a.attnum
      )
  LOOP
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (tenant_id)',
                   'idx_' || r.tbl || '_tenant_id', r.tbl);
    RAISE NOTICE 'Índice criado em %', r.tbl;
  END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS idx_crediario_parcelas_cliente_status
  ON public.crediario_parcelas (tenant_id, cliente_id, status);

CREATE INDEX IF NOT EXISTS idx_caixa_sessoes_loja_status
  ON public.caixa_sessoes (tenant_id, loja_id, status)
  WHERE status = 'aberto';

CREATE INDEX IF NOT EXISTS idx_pagamentos_venda_venda
  ON public.pagamentos_venda (tenant_id, venda_id);

CREATE INDEX IF NOT EXISTS idx_itens_venda_venda
  ON public.itens_venda (tenant_id, venda_id);

CREATE INDEX IF NOT EXISTS idx_comissoes_vendedor
  ON public.comissoes (tenant_id, vendedor_id, status);

CREATE INDEX IF NOT EXISTS idx_mov_estoque_variante
  ON public.movimentacoes_estoque (tenant_id, variante_id, created_at DESC);