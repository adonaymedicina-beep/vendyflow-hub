-- 1. Ambiente por tenant
ALTER TABLE public.configuracoes_fiscais
  ADD COLUMN IF NOT EXISTS ambiente text NOT NULL DEFAULT 'homologacao';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'configuracoes_fiscais_ambiente_check'
  ) THEN
    ALTER TABLE public.configuracoes_fiscais
      ADD CONSTRAINT configuracoes_fiscais_ambiente_check
      CHECK (ambiente IN ('homologacao','producao'));
  END IF;
END $$;

-- 2. Ambiente por nota
ALTER TABLE public.notas_fiscais
  ADD COLUMN IF NOT EXISTS ambiente text NOT NULL DEFAULT 'homologacao';

-- 3. Trigger contador
CREATE OR REPLACE FUNCTION public.fn_incrementar_contador_notas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'autorizada'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'autorizada') THEN
    UPDATE public.configuracoes_fiscais
      SET notas_emitidas_mes_atual = COALESCE(notas_emitidas_mes_atual, 0) + 1,
          updated_at = now()
    WHERE tenant_id = NEW.tenant_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_incrementar_contador_notas ON public.notas_fiscais;
CREATE TRIGGER trg_incrementar_contador_notas
  AFTER INSERT OR UPDATE OF status ON public.notas_fiscais
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_incrementar_contador_notas();

-- 4. Reset mensal
CREATE OR REPLACE FUNCTION public.fn_reset_contador_notas()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.configuracoes_fiscais SET notas_emitidas_mes_atual = 0;
$$;

DO $$
BEGIN
  PERFORM cron.unschedule('reset-fiscal-counter');
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

SELECT cron.schedule(
  'reset-fiscal-counter',
  '5 0 1 * *',
  $$ SELECT public.fn_reset_contador_notas(); $$
);