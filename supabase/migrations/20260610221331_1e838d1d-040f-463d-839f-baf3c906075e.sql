ALTER TABLE public.produtos ADD COLUMN IF NOT EXISTS codigo_barras TEXT UNIQUE;

CREATE OR REPLACE FUNCTION public.generate_ean13()
RETURNS TRIGGER AS $$
DECLARE
  base TEXT;
  i INT;
  digit INT;
  sum_val INT := 0;
  check_digit INT;
BEGIN
  IF NEW.codigo_barras IS NULL OR NEW.codigo_barras = '' THEN
    base := '789' || LPAD(FLOOR(RANDOM() * 1000000000)::TEXT, 9, '0');
    FOR i IN 1..12 LOOP
      digit := SUBSTRING(base FROM i FOR 1)::INT;
      IF i % 2 = 0 THEN
        sum_val := sum_val + digit * 3;
      ELSE
        sum_val := sum_val + digit;
      END IF;
    END LOOP;
    check_digit := (10 - (sum_val % 10)) % 10;
    NEW.codigo_barras := base || check_digit::TEXT;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trigger_generate_ean13 ON public.produtos;
CREATE TRIGGER trigger_generate_ean13
BEFORE INSERT ON public.produtos
FOR EACH ROW EXECUTE FUNCTION public.generate_ean13();