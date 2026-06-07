-- Storage policies for 'backups' bucket
CREATE POLICY "Service role can do everything on backups"
ON storage.objects FOR ALL
TO service_role
USING (bucket_id = 'backups')
WITH CHECK (bucket_id = 'backups');

CREATE POLICY "Users can read their own tenant backups"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'backups' AND
  (storage.foldername(name))[1] IN (
    SELECT tenant_id::text FROM public.tenant_members WHERE user_id = auth.uid()
  )
);
