-- Tabela de chamados de suporte (separada de support_tickets para o fluxo "Abrir chamado" novo)
CREATE TABLE IF NOT EXISTS public.chamados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  numero bigserial UNIQUE NOT NULL,
  tenant_id uuid,
  usuario_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  categoria text NOT NULL,
  modulo text,
  descricao text NOT NULL,
  passos text,
  anexos jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'aberto',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  CONSTRAINT chamados_status_check CHECK (status IN ('aberto','em_andamento','resolvido','fechado'))
);

CREATE INDEX IF NOT EXISTS idx_chamados_usuario ON public.chamados(usuario_id);
CREATE INDEX IF NOT EXISTS idx_chamados_status ON public.chamados(status);

GRANT SELECT, INSERT, UPDATE ON public.chamados TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.chamados_numero_seq TO authenticated;
GRANT ALL ON public.chamados TO service_role;
GRANT ALL ON SEQUENCE public.chamados_numero_seq TO service_role;

ALTER TABLE public.chamados ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem seus próprios chamados"
  ON public.chamados FOR SELECT TO authenticated
  USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários criam seus próprios chamados"
  ON public.chamados FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários atualizam seus próprios chamados"
  ON public.chamados FOR UPDATE TO authenticated
  USING (auth.uid() = usuario_id)
  WITH CHECK (auth.uid() = usuario_id);

CREATE TRIGGER trg_chamados_updated_at
  BEFORE UPDATE ON public.chamados
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS policies para o bucket chamados-anexos (bucket criado via tool depois)
CREATE POLICY "Usuários fazem upload em sua pasta de chamados"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'chamados-anexos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Usuários leem seus próprios anexos de chamados"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'chamados-anexos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Usuários removem seus próprios anexos de chamados"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'chamados-anexos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );