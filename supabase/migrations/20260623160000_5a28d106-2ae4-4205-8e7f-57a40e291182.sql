
GRANT SELECT, UPDATE (nota, comentario, respondido_em, sentimento) ON public.nps_respostas TO anon;

CREATE POLICY "Anon le nps pendente por token"
ON public.nps_respostas FOR SELECT TO anon
USING (respondido_em IS NULL);

CREATE POLICY "Anon responde nps pendente"
ON public.nps_respostas FOR UPDATE TO anon
USING (respondido_em IS NULL)
WITH CHECK (nota >= 0 AND nota <= 10);
