-- 1. TABELA DE LOGS DE BACKUP
CREATE TABLE IF NOT EXISTS public.backup_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('completo', 'incremental', 'manual')),
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'sucesso', 'erro')),
  arquivo_url text,
  tamanho_bytes bigint,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. MELHORIAS EM LOJAS (MULTI-LOJA)
ALTER TABLE public.lojas ADD COLUMN IF NOT EXISTS responsavel_id uuid REFERENCES auth.users(id);
ALTER TABLE public.lojas ADD COLUMN IF NOT EXISTS telefone_contato text;
ALTER TABLE public.lojas ADD COLUMN IF NOT EXISTS cnpj_especifico text;

-- 3. RPC PARA RELATÓRIO CONSOLIDADO MULTI-LOJA
CREATE OR REPLACE FUNCTION public.get_vendas_consolidadas(_tenant_id uuid, _inicio date, _fim date)
RETURNS TABLE (
  loja_nome text,
  total_vendas bigint,
  faturamento_total numeric
) AS $$
BEGIN
  -- Validar feature multi_loja
  IF NOT public.check_feature(_tenant_id, 'multi_loja') THEN
    RETURN QUERY 
    SELECT 
      l.nome as loja_nome, 
      COUNT(v.id) as total_vendas, 
      SUM(v.total)::numeric as faturamento_total
    FROM public.lojas l
    LEFT JOIN public.vendas v ON v.loja_id = l.id
    WHERE l.tenant_id = _tenant_id 
    AND l.is_principal = true
    AND v.status = 'finalizada'
    AND v.created_at::date BETWEEN _inicio AND _fim
    GROUP BY l.nome;
  ELSE
    RETURN QUERY 
    SELECT 
      l.nome as loja_nome, 
      COUNT(v.id) as total_vendas, 
      SUM(v.total)::numeric as faturamento_total
    FROM public.lojas l
    LEFT JOIN public.vendas v ON v.loja_id = l.id
    WHERE l.tenant_id = _tenant_id
    AND v.status = 'finalizada'
    AND v.created_at::date BETWEEN _inicio AND _fim
    GROUP BY l.nome;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 4. PROCEDIMENTO DE MANUTENÇÃO (LIMPEZA)
CREATE OR REPLACE FUNCTION public.job_limpeza_sistema()
RETURNS void AS $$
BEGIN
  -- Limpar rate limits antigos (mais de 24h)
  DELETE FROM public.public_rate_limits WHERE window_start < (now() - interval '24 hours');
  
  -- Limpar logs de sistema com mais de 30 dias
  DELETE FROM public.system_health_logs WHERE created_at < (now() - interval '30 days');
  
  -- Registrar atividade no audit
  INSERT INTO public.audit_logs (action, resource, details)
  VALUES ('job_limpeza_executado', 'sistema', '{"status": "sucesso"}');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. RLS E GRANTS
ALTER TABLE public.backup_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "isolamento_tenant_backup" ON public.backup_logs FOR ALL USING (tenant_id = my_tenant_id());

GRANT ALL ON public.backup_logs TO service_role;
GRANT SELECT ON public.backup_logs TO authenticated;
