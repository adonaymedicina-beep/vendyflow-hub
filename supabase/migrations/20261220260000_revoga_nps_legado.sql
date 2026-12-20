-- As versões antigas do NPS não são mais usadas pela página pública (v2); fecham-se para anon/authenticated.
REVOKE EXECUTE ON FUNCTION public.get_nps_by_token(uuid), public.responder_nps(uuid, integer, text) FROM PUBLIC, anon, authenticated;
