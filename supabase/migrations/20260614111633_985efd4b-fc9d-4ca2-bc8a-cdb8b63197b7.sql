
CREATE POLICY "support_att_read" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'support-attachments' AND (
    public.is_platform_admin() OR
    EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id::text = (storage.foldername(name))[1]
        AND t.user_id = auth.uid()
    )
  )
);
CREATE POLICY "support_att_insert" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'support-attachments' AND (
    public.is_platform_admin() OR
    EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id::text = (storage.foldername(name))[1]
        AND t.user_id = auth.uid()
    )
  )
);
