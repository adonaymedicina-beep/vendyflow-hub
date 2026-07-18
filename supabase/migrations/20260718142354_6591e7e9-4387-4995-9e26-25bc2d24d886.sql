-- Sprint 2 P2-1: move pg_trgm and unaccent out of public schema.
-- pg_net stays in public — referenced by pg_cron jobs and platform triggers.
ALTER EXTENSION pg_trgm SET SCHEMA extensions;
ALTER EXTENSION unaccent SET SCHEMA extensions;

-- Ensure search_path includes extensions so unqualified operator/function
-- references (e.g. `col %% 'term'`, `unaccent(col)`) keep resolving.
-- Supabase's default search_path for authenticated/anon roles already
-- includes 'extensions', but we make it explicit at the database level.
DO $$
BEGIN
  EXECUTE 'ALTER ROLE authenticated SET search_path = public, extensions';
  EXECUTE 'ALTER ROLE anon SET search_path = public, extensions';
  EXECUTE 'ALTER ROLE service_role SET search_path = public, extensions';
EXCEPTION WHEN insufficient_privilege THEN
  -- Managed platform may block this; the schema move above is enough.
  NULL;
END $$;