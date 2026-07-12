-- R-02: Reconciliar status de parcelas de crediário
-- Fonte da verdade = enum status_parcela. Todo pendente com data_vencimento < hoje vira 'vencido'.

CREATE OR REPLACE FUNCTION public.flip_parcelas_vencidas()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  affected integer;
BEGIN
  UPDATE public.crediario_parcelas
     SET status = 'vencido'
   WHERE status = 'pendente'
     AND data_vencimento IS NOT NULL
     AND data_vencimento < CURRENT_DATE;
  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected;
END;
$$;

REVOKE ALL ON FUNCTION public.flip_parcelas_vencidas() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.flip_parcelas_vencidas() TO service_role;

-- Trigger para inserts/updates: se cair pendente com data no passado, já grava vencido
CREATE OR REPLACE FUNCTION public.trg_parcela_marca_vencida()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'pendente'
     AND NEW.data_vencimento IS NOT NULL
     AND NEW.data_vencimento < CURRENT_DATE THEN
    NEW.status := 'vencido';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS crediario_parcelas_marca_vencida ON public.crediario_parcelas;
CREATE TRIGGER crediario_parcelas_marca_vencida
BEFORE INSERT OR UPDATE OF status, data_vencimento
ON public.crediario_parcelas
FOR EACH ROW
EXECUTE FUNCTION public.trg_parcela_marca_vencida();

-- Backfill imediato (roda uma vez ao aplicar a migration)
SELECT public.flip_parcelas_vencidas();

-- Cron diário 00:10 UTC
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('flip-parcelas-vencidas-daily')
      WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'flip-parcelas-vencidas-daily');
    PERFORM cron.schedule(
      'flip-parcelas-vencidas-daily',
      '10 0 * * *',
      $cron$ SELECT public.flip_parcelas_vencidas(); $cron$
    );
  END IF;
END $$;