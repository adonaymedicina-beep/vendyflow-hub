CREATE TABLE IF NOT EXISTS public.trocas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  venda_id uuid REFERENCES public.vendas(id) ON DELETE SET NULL,
  tipo text NOT NULL DEFAULT 'troca' CHECK (tipo IN ('troca','devolucao')),
  motivo text NOT NULL,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovada','rejeitada','concluida')),
  aprovada_por uuid,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.trocas TO authenticated;
GRANT ALL ON public.trocas TO service_role;

ALTER TABLE public.trocas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "isolamento_tenant_trocas" ON public.trocas
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

CREATE TRIGGER update_trocas_updated_at BEFORE UPDATE ON public.trocas
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_trocas_tenant_status ON public.trocas(tenant_id, status);