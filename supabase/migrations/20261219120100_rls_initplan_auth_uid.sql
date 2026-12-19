-- Desempenho: troca auth.uid()/jwt()/role() por (select auth.xxx()) nas políticas RLS,
-- para o Postgres avaliar uma vez por consulta e não uma vez por linha.
DO $$
DECLARE
  r record;
  new_using text;
  new_check text;
  stmt text;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        (qual ~* 'auth\.(uid|jwt|role)\(\)' AND qual !~* 'select\s+auth\.')
        OR (with_check ~* 'auth\.(uid|jwt|role)\(\)' AND with_check !~* 'select\s+auth\.')
      )
  LOOP
    new_using := r.qual;
    new_check := r.with_check;
    IF new_using IS NOT NULL AND new_using !~* 'select\s+auth\.' THEN
      new_using := regexp_replace(new_using, 'auth\.(uid|jwt|role)\(\)', '(select auth.\1())', 'g');
    END IF;
    IF new_check IS NOT NULL AND new_check !~* 'select\s+auth\.' THEN
      new_check := regexp_replace(new_check, 'auth\.(uid|jwt|role)\(\)', '(select auth.\1())', 'g');
    END IF;
    stmt := format('ALTER POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
    IF new_using IS NOT NULL THEN stmt := stmt || ' USING (' || new_using || ')'; END IF;
    IF new_check IS NOT NULL THEN stmt := stmt || ' WITH CHECK (' || new_check || ')'; END IF;
    EXECUTE stmt;
  END LOOP;
END $$;
