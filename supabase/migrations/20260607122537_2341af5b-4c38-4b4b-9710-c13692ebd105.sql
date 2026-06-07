-- 1. CONFIGURAÇÕES GLOBAIS DA PLATAFORMA
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  maintenance_mode boolean DEFAULT false,
  signup_enabled boolean DEFAULT true,
  max_tenants integer DEFAULT 60,
  support_whatsapp text,
  platform_fee_percent decimal(5,2) DEFAULT 0.0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. WHITE/BLACK LIST DE SEGURANÇA
CREATE TABLE IF NOT EXISTS public.security_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('whitelist_ip', 'blacklist_ip', 'restricted_domain')),
  value text NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. LOGS DE SISTEMA E PERFORMANCE
CREATE TABLE IF NOT EXISTS public.system_health_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service text NOT NULL, -- 'zapi', 'abacatepay', 'database', 'edge_functions'
  status text NOT NULL CHECK (status IN ('operational', 'degraded', 'down')),
  latency_ms integer,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. PORTAL DO CONTADOR (LOGS DE ACESSO)
CREATE TABLE IF NOT EXISTS public.contador_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  contador_email text NOT NULL,
  action text NOT NULL, -- 'export_xml', 'view_dre', 'download_relatorio'
  ip inet,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS E SEGURANÇA
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_health_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contador_access_logs ENABLE ROW LEVEL SECURITY;

-- Apenas superadmins podem ver/editar configurações globais
CREATE POLICY "superadmin_full_access_settings" ON public.platform_settings FOR ALL USING (is_superadmin());
CREATE POLICY "superadmin_full_access_rules" ON public.security_rules FOR ALL USING (is_superadmin());
CREATE POLICY "superadmin_full_access_health" ON public.system_health_logs FOR ALL USING (is_superadmin());

-- Contador vê apenas o que foi permitido pelo seu tenant
CREATE POLICY "contador_tenant_access" ON public.contador_access_logs FOR ALL USING (tenant_id = my_tenant_id());

GRANT ALL ON public.platform_settings TO service_role;
GRANT ALL ON public.security_rules TO service_role;
GRANT ALL ON public.system_health_logs TO service_role;
GRANT ALL ON public.contador_access_logs TO service_role;

GRANT SELECT ON public.platform_settings TO authenticated; -- Tenats podem ver se está em manutenção
