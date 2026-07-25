ALTER TABLE public.migration_jobs DROP CONSTRAINT IF EXISTS migration_jobs_status_check;
ALTER TABLE public.migration_jobs ADD CONSTRAINT migration_jobs_status_check CHECK (status = ANY (ARRAY['draft','pending','processing','completed','error','pendente','processando','concluido','erro']));
ALTER TABLE public.migration_jobs DROP CONSTRAINT IF EXISTS migration_jobs_tipo_check;
ALTER TABLE public.migration_jobs ADD CONSTRAINT migration_jobs_tipo_check CHECK (tipo = ANY (ARRAY['clientes','produtos','estoque','funcionarios']));