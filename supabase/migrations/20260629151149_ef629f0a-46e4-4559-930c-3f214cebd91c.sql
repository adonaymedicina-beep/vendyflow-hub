DO $$
DECLARE
  dashboard_table text;
BEGIN
  FOREACH dashboard_table IN ARRAY ARRAY[
    'vendas',
    'itens_venda',
    'pagamentos_venda',
    'caixa_movimentacoes',
    'caixa_sessoes',
    'clientes',
    'produto_variantes',
    'lancamentos_financeiros',
    'crediario_parcelas',
    'parcelas_crediario',
    'metas_loja',
    'nps_respostas',
    'csat_respostas',
    'cupons'
  ] LOOP
    IF to_regclass(format('public.%I', dashboard_table)) IS NOT NULL
      AND NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = dashboard_table
      ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', dashboard_table);
    END IF;
  END LOOP;
END $$;