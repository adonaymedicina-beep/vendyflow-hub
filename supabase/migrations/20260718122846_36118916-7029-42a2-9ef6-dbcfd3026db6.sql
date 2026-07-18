CREATE UNIQUE INDEX IF NOT EXISTS uq_config_fidelidade_tenant
  ON public.configuracoes_fidelidade (tenant_id);