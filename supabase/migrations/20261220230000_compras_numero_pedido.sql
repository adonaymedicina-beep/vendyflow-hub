-- Número do pedido de compra, sequencial por loja (conta).
ALTER TABLE public.compras ADD COLUMN IF NOT EXISTS numero integer;

DO $$
DECLARE r record; i integer;
BEGIN
  FOR r IN SELECT DISTINCT tenant_id FROM public.compras WHERE numero IS NULL LOOP
    i := coalesce((SELECT max(numero) FROM public.compras WHERE tenant_id = r.tenant_id), 0);
    UPDATE public.compras c SET numero = s.rn + i
    FROM (SELECT id, row_number() OVER (ORDER BY created_at, id) AS rn FROM public.compras WHERE tenant_id = r.tenant_id AND numero IS NULL) s
    WHERE c.id = s.id;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.fn_compras_numero() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.numero IS NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('compras_numero_' || NEW.tenant_id::text));
    SELECT coalesce(max(numero), 0) + 1 INTO NEW.numero FROM public.compras WHERE tenant_id = NEW.tenant_id;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_compras_numero ON public.compras;
CREATE TRIGGER trg_compras_numero BEFORE INSERT ON public.compras FOR EACH ROW EXECUTE FUNCTION public.fn_compras_numero();
CREATE UNIQUE INDEX IF NOT EXISTS uq_compras_tenant_numero ON public.compras (tenant_id, numero);
