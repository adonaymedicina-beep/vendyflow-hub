-- RLS for migration_jobs
ALTER TABLE public.migration_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own migration jobs"
ON public.migration_jobs FOR SELECT
TO authenticated
USING (auth.uid() IN (
    SELECT user_id FROM public.tenant_members WHERE tenant_id = migration_jobs.tenant_id
));

CREATE POLICY "Users can create migration jobs"
ON public.migration_jobs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IN (
    SELECT user_id FROM public.tenant_members WHERE tenant_id = migration_jobs.tenant_id
));

CREATE POLICY "Users can update their own migration jobs"
ON public.migration_jobs FOR UPDATE
TO authenticated
USING (auth.uid() IN (
    SELECT user_id FROM public.tenant_members WHERE tenant_id = migration_jobs.tenant_id
));

-- RLS for migration_rows
ALTER TABLE public.migration_rows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own migration rows"
ON public.migration_rows FOR SELECT
TO authenticated
USING (auth.uid() IN (
    SELECT user_id FROM public.tenant_members WHERE tenant_id = migration_rows.tenant_id
));

CREATE POLICY "Users can create migration rows"
ON public.migration_rows FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IN (
    SELECT user_id FROM public.tenant_members WHERE tenant_id = migration_rows.tenant_id
));

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.migration_jobs TO authenticated;
GRANT ALL ON public.migration_jobs TO service_role;

GRANT SELECT, INSERT, DELETE ON public.migration_rows TO authenticated;
GRANT ALL ON public.migration_rows TO service_role;

-- Storage policies for 'migrations' bucket
CREATE POLICY "Users can upload migration files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'migrations');

CREATE POLICY "Users can view their own migration files"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'migrations');
