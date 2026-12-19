-- Preparacao: ignora triggers/FKs durante a carga e limpa dados de exemplo/seed do banco novo.
-- O banco antigo e a fonte da verdade, entao as tabelas do schema public sao esvaziadas antes.
SET session_replication_role = replica;

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('TRUNCATE TABLE public.%I CASCADE', r.tablename);
  END LOOP;
END $$;
