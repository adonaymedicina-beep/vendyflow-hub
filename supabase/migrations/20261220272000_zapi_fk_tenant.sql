ALTER TABLE public.configuracoes_zapi DROP CONSTRAINT IF EXISTS configuracoes_zapi_tenant_id_fkey;
ALTER TABLE public.configuracoes_zapi ADD CONSTRAINT configuracoes_zapi_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX IF NOT EXISTS uq_zapi_instance ON public.configuracoes_zapi (instance_id);
