-- Policies for funcionario-documentos bucket, scoped by tenant via path prefix "<tenant_id>/..."
CREATE POLICY "tenant read funcionario docs"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'funcionario-documentos'
  AND (storage.foldername(name))[1] IN (
    SELECT tenant_id::text FROM public.tenant_members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "tenant insert funcionario docs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'funcionario-documentos'
  AND (storage.foldername(name))[1] IN (
    SELECT tenant_id::text FROM public.tenant_members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "tenant delete funcionario docs"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'funcionario-documentos'
  AND (storage.foldername(name))[1] IN (
    SELECT tenant_id::text FROM public.tenant_members WHERE user_id = auth.uid()
  )
);