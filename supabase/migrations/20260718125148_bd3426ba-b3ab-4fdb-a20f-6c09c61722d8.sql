-- Adiciona restrição de unicidade (case-insensitive) no e-mail da waitlist
-- para bloquear duplicatas de spam. Verificado antes: nenhuma duplicata existente.
-- Observação: só existe uma policy de INSERT (waitlist_public_insert); a
-- 'public_insert_waitlist' citada na auditoria já havia sido removida.
CREATE UNIQUE INDEX IF NOT EXISTS waitlist_email_lower_uidx
  ON public.waitlist (lower(email));