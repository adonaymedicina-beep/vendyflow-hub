
DROP POLICY IF EXISTS "Users can manage their own referral config" ON public.referral_configs;

CREATE POLICY "Tenant members manage own referral config"
ON public.referral_configs
FOR ALL
TO authenticated
USING (tenant_id = public.my_tenant_id())
WITH CHECK (tenant_id = public.my_tenant_id());
