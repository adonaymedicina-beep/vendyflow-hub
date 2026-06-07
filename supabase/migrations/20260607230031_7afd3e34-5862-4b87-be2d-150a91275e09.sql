ALTER TABLE public.lubot_conversas REPLICA IDENTITY FULL;
ALTER TABLE public.lubot_mensagens REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lubot_conversas;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lubot_mensagens;