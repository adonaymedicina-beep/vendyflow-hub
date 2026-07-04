
-- 1) Função que gera um EAN-13 válido (prefixo 200 = uso interno GS1)
CREATE OR REPLACE FUNCTION public.generate_internal_ean13()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  base text;
  digits int[];
  s int := 0;
  i int;
  check_digit int;
  candidate text;
  exists_count int;
BEGIN
  LOOP
    -- 12 dígitos: "200" + 9 aleatórios
    base := '200' || lpad(floor(random() * 1000000000)::bigint::text, 9, '0');

    -- calcula dígito verificador (EAN-13)
    s := 0;
    FOR i IN 1..12 LOOP
      IF i % 2 = 1 THEN
        s := s + (substr(base, i, 1))::int * 1;
      ELSE
        s := s + (substr(base, i, 1))::int * 3;
      END IF;
    END LOOP;
    check_digit := (10 - (s % 10)) % 10;
    candidate := base || check_digit::text;

    -- garante unicidade
    SELECT count(*) INTO exists_count FROM public.produtos WHERE ean = candidate;
    EXIT WHEN exists_count = 0;
  END LOOP;

  RETURN candidate;
END;
$$;

-- 2) Trigger BEFORE INSERT/UPDATE: preenche EAN quando vier nulo ou vazio
CREATE OR REPLACE FUNCTION public.auto_fill_produto_ean()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.ean IS NULL OR btrim(NEW.ean) = '' THEN
    NEW.ean := public.generate_internal_ean13();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_fill_produto_ean ON public.produtos;
CREATE TRIGGER trg_auto_fill_produto_ean
BEFORE INSERT OR UPDATE OF ean ON public.produtos
FOR EACH ROW
EXECUTE FUNCTION public.auto_fill_produto_ean();

-- 3) Backfill dos produtos existentes sem EAN
UPDATE public.produtos
SET ean = public.generate_internal_ean13()
WHERE ean IS NULL OR btrim(ean) = '';
