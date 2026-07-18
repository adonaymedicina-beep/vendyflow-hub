DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'fidelidade_config' AND c.relkind = 'r'
  ) THEN
    EXECUTE 'ALTER TABLE public.fidelidade_config RENAME TO _deprecated_fidelidade_config';
  END IF;
END $$;