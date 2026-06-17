-- 1) Tabela onboarding_phases (1 linha por tenant)
CREATE TABLE public.onboarding_phases (
  tenant_id uuid PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  phase1_complete boolean NOT NULL DEFAULT false,
  phase2_complete boolean NOT NULL DEFAULT false,
  phase3_complete boolean NOT NULL DEFAULT false,
  phase1_completed_at timestamptz,
  phase2_completed_at timestamptz,
  phase3_completed_at timestamptz,
  skipped_steps text[] NOT NULL DEFAULT '{}',
  active_step text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.onboarding_phases TO authenticated;
GRANT ALL ON public.onboarding_phases TO service_role;

ALTER TABLE public.onboarding_phases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can read own onboarding_phases"
  ON public.onboarding_phases FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.tenant_members tm
            WHERE tm.tenant_id = onboarding_phases.tenant_id AND tm.user_id = auth.uid())
    OR public.is_superadmin()
  );

CREATE POLICY "Tenant members can insert own onboarding_phases"
  ON public.onboarding_phases FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.tenant_members tm
            WHERE tm.tenant_id = onboarding_phases.tenant_id AND tm.user_id = auth.uid())
  );

CREATE POLICY "Tenant members can update own onboarding_phases"
  ON public.onboarding_phases FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.tenant_members tm
            WHERE tm.tenant_id = onboarding_phases.tenant_id AND tm.user_id = auth.uid())
  );

CREATE TRIGGER trg_onboarding_phases_updated_at
  BEFORE UPDATE ON public.onboarding_phases
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2) Estender onboarding_steps com colunas para analytics granular
ALTER TABLE public.onboarding_steps
  ADD COLUMN IF NOT EXISTS event text,
  ADD COLUMN IF NOT EXISTS field_errors jsonb,
  ADD COLUMN IF NOT EXISTS user_id uuid,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_onboarding_steps_tenant_event
  ON public.onboarding_steps(tenant_id, event, created_at DESC);

-- 3) Backfill: criar linha em onboarding_phases para cada tenant existente.
-- phase1 = true se tem pelo menos 1 produto E ao menos 1 loja
INSERT INTO public.onboarding_phases (tenant_id, phase1_complete, phase1_completed_at)
SELECT
  t.id,
  (EXISTS (SELECT 1 FROM public.produtos p WHERE p.tenant_id = t.id)
   AND EXISTS (SELECT 1 FROM public.lojas l WHERE l.tenant_id = t.id)) AS p1,
  CASE WHEN (EXISTS (SELECT 1 FROM public.produtos p WHERE p.tenant_id = t.id)
             AND EXISTS (SELECT 1 FROM public.lojas l WHERE l.tenant_id = t.id))
       THEN now() ELSE NULL END
FROM public.tenants t
ON CONFLICT (tenant_id) DO NOTHING;

-- 4) Trigger: cria linha automaticamente quando um novo tenant é criado
CREATE OR REPLACE FUNCTION public.fn_create_onboarding_phases()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.onboarding_phases (tenant_id) VALUES (NEW.id)
  ON CONFLICT (tenant_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_create_onboarding_phases ON public.tenants;
CREATE TRIGGER trg_create_onboarding_phases
  AFTER INSERT ON public.tenants
  FOR EACH ROW EXECUTE FUNCTION public.fn_create_onboarding_phases();