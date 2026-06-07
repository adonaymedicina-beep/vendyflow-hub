
CREATE POLICY "tenant_assets_select" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'tenant-assets'
  AND EXISTS (
    SELECT 1 FROM public.tenant_members tm
    WHERE tm.user_id = auth.uid()
    AND tm.tenant_id::text = (storage.foldername(name))[2]
  )
);

CREATE POLICY "tenant_assets_insert" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'tenant-assets'
  AND EXISTS (
    SELECT 1 FROM public.tenant_members tm
    WHERE tm.user_id = auth.uid()
    AND tm.tenant_id::text = (storage.foldername(name))[2]
  )
);

CREATE POLICY "tenant_assets_update" ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'tenant-assets'
  AND EXISTS (
    SELECT 1 FROM public.tenant_members tm
    WHERE tm.user_id = auth.uid()
    AND tm.tenant_id::text = (storage.foldername(name))[2]
  )
);
