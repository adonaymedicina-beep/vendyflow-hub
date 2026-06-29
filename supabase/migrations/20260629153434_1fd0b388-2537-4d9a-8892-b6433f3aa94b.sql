DO $$
BEGIN
  IF to_regclass('public.movimentacoes_estoque') IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'movimentacoes_estoque'
    ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.movimentacoes_estoque;
  END IF;
END $$;