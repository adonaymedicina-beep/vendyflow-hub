CREATE OR REPLACE FUNCTION public.normalize_subscription_billing_cycle()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.billing_cycle := CASE lower(trim(coalesce(NEW.billing_cycle, 'monthly')))
    WHEN 'mensal' THEN 'monthly'
    WHEN 'month' THEN 'monthly'
    WHEN 'monthly' THEN 'monthly'
    WHEN 'anual' THEN 'annual'
    WHEN 'ano' THEN 'annual'
    WHEN 'year' THEN 'annual'
    WHEN 'yearly' THEN 'annual'
    WHEN 'annual' THEN 'annual'
    ELSE NEW.billing_cycle
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS normalize_subscription_billing_cycle_before_save ON public.subscriptions;
CREATE TRIGGER normalize_subscription_billing_cycle_before_save
BEFORE INSERT OR UPDATE OF billing_cycle ON public.subscriptions
FOR EACH ROW
EXECUTE FUNCTION public.normalize_subscription_billing_cycle();