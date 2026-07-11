CREATE TABLE public.artigos_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  artigo_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  util boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, artigo_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.artigos_feedback TO authenticated;
GRANT ALL ON public.artigos_feedback TO service_role;

ALTER TABLE public.artigos_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant read artigos_feedback"
  ON public.artigos_feedback FOR SELECT
  TO authenticated
  USING (tenant_id = public.my_tenant_id());

CREATE POLICY "user insert own artigo vote"
  ON public.artigos_feedback FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND tenant_id = public.my_tenant_id());

CREATE POLICY "user update own artigo vote"
  ON public.artigos_feedback FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND tenant_id = public.my_tenant_id())
  WITH CHECK (user_id = auth.uid() AND tenant_id = public.my_tenant_id());

CREATE POLICY "user delete own artigo vote"
  ON public.artigos_feedback FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() AND tenant_id = public.my_tenant_id());

CREATE INDEX artigos_feedback_artigo_idx ON public.artigos_feedback (tenant_id, artigo_id);

CREATE TRIGGER trg_artigos_feedback_updated_at
  BEFORE UPDATE ON public.artigos_feedback
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();