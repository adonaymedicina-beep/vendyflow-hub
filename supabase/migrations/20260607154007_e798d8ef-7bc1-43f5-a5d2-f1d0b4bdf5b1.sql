-- Ensure storage bucket exists
-- Note: Storage buckets are created via tool, but we need policies here
-- Create backup_logs if not exists (already exists but ensuring structure)
CREATE TABLE IF NOT EXISTS public.backup_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('automatico', 'manual', 'seguranca')),
    status TEXT NOT NULL DEFAULT 'processando' CHECK (status IN ('sucesso', 'erro', 'processando')),
    arquivo_url TEXT,
    tamanho_bytes BIGINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_backup_logs_tenant_id ON public.backup_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_backup_logs_tipo ON public.backup_logs(tipo);

-- Enable RLS
ALTER TABLE public.backup_logs ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own tenant backups"
    ON public.backup_logs FOR SELECT
    USING (auth.uid() IN (
        SELECT user_id FROM public.tenant_members WHERE tenant_id = backup_logs.tenant_id
    ));

-- Grant access
GRANT SELECT, INSERT, UPDATE ON public.backup_logs TO authenticated;
GRANT ALL ON public.backup_logs TO service_role;

-- Storage policies (assuming 'backups' bucket is created via tool)
-- We'll handle bucket creation next
