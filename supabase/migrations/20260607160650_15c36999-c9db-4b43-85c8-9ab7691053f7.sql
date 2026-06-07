CREATE TABLE IF NOT EXISTS public.referral_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    code TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.referral_configs TO authenticated;
GRANT ALL ON public.referral_configs TO service_role;

ALTER TABLE public.referral_configs ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can manage their own referral config' AND tablename = 'referral_configs') THEN
        CREATE POLICY "Users can manage their own referral config" ON public.referral_configs
            FOR ALL USING (tenant_id = (auth.jwt() ->> 'tenant_id')::uuid);
    END IF;
END $$;

CREATE OR REPLACE FUNCTION public.generate_referral_code() RETURNS trigger AS $$
BEGIN
    IF NEW.code IS NULL THEN
        NEW.code := upper(substring(md5(random()::text) from 1 for 8));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_referral_code ON public.referral_configs;
CREATE TRIGGER trigger_generate_referral_code
    BEFORE INSERT ON public.referral_configs
    FOR EACH ROW EXECUTE FUNCTION public.generate_referral_code();
