-- V-37: restringir leitura de feature_flags a super-admins.
-- As RPCs has_feature() / get_feature_limit() são SECURITY DEFINER e continuam
-- funcionando para todos os usuários — o app não precisa ler a tabela crua.

DROP POLICY IF EXISTS "feature_flags_read_all" ON public.feature_flags;
DROP POLICY IF EXISTS "Anyone authenticated can view feature_flags" ON public.feature_flags;

CREATE POLICY feature_flags_read_superadmin
  ON public.feature_flags
  FOR SELECT
  TO authenticated
  USING (public.is_superadmin());

-- Revogar acesso anônimo (só service_role e authenticated com policy passam).
REVOKE SELECT ON public.feature_flags FROM anon;
