-- Remove duplicates before adding constraint
DELETE FROM public.dashboard_preferences a
USING public.dashboard_preferences b
WHERE a.ctid < b.ctid
  AND a.user_id = b.user_id
  AND a.loja_id IS NOT DISTINCT FROM b.loja_id;

-- Unique indexes covering both NULL and NOT NULL loja_id (NULL = global preference)
CREATE UNIQUE INDEX IF NOT EXISTS dashboard_preferences_user_loja_uniq
  ON public.dashboard_preferences (user_id, loja_id)
  WHERE loja_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS dashboard_preferences_user_global_uniq
  ON public.dashboard_preferences (user_id)
  WHERE loja_id IS NULL;