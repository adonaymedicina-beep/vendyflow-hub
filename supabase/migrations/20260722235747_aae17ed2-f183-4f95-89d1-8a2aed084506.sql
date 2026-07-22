CREATE POLICY "Contador can view own access rows"
ON public.portal_contador_acessos
FOR SELECT
TO authenticated
USING (user_id = auth.uid());