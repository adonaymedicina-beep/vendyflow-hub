-- Regras de envio do WhatsApp (horário, limite por dia, intervalo) + pausa + status "cancelado" na fila.
ALTER TABLE public.fila_mensagens DROP CONSTRAINT IF EXISTS fila_mensagens_status_check;
ALTER TABLE public.fila_mensagens ADD CONSTRAINT fila_mensagens_status_check
  CHECK (status = ANY (ARRAY['pendente','processando','enviado','erro','cancelado']));

CREATE OR REPLACE FUNCTION public.set_envio_config(
  _tenant uuid, _pausado boolean, _inicio integer, _fim integer,
  _limite integer, _int_min integer, _int_max integer
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  IF NOT EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = auth.uid() AND tenant_id = _tenant AND role IN ('admin','gerente')) THEN
    RAISE EXCEPTION 'Somente dona ou gerente';
  END IF;
  IF _inicio < 0 OR _inicio > 23 OR _fim < 1 OR _fim > 24 OR _fim <= _inicio THEN RAISE EXCEPTION 'Horário inválido'; END IF;
  IF _limite < 1 OR _limite > 1000 THEN RAISE EXCEPTION 'Limite por dia inválido'; END IF;
  IF _int_min < 0 OR _int_max < _int_min OR _int_max > 600 THEN RAISE EXCEPTION 'Intervalo inválido'; END IF;
  UPDATE public.tenants SET settings = jsonb_set(coalesce(settings,'{}'::jsonb), '{envio}',
    jsonb_build_object('pausado', coalesce(_pausado,false), 'inicio', _inicio, 'fim', _fim,
                       'limite_dia', _limite, 'intervalo_min', _int_min, 'intervalo_max', _int_max), true)
  WHERE id = _tenant;
END $$;
REVOKE ALL ON FUNCTION public.set_envio_config(uuid,boolean,integer,integer,integer,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_envio_config(uuid,boolean,integer,integer,integer,integer,integer) TO authenticated;
