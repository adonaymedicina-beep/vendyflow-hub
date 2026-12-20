-- Pesquisa de satisfação (link público): nome da loja/cliente, crédito de agradecimento e "Sair da lista".
CREATE OR REPLACE FUNCTION public.get_nps_info(p_token uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'loja', coalesce(t.store_name, 'a loja'),
    'nome', split_part(coalesce(nullif(trim(c.nome), ''), ''), ' ', 1),
    'respondido', n.respondido_em IS NOT NULL,
    'credito_cents', coalesce((t.settings->'pesquisa'->>'credito_cents')::int, 1000)
  )
  FROM public.nps_respostas n
  JOIN public.tenants t ON t.id = n.tenant_id
  LEFT JOIN public.clientes c ON c.id = n.cliente_id
  WHERE n.token = p_token
  LIMIT 1
$$;
GRANT EXECUTE ON FUNCTION public.get_nps_info(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.responder_nps_v2(p_token uuid, p_nota integer, p_comentario text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_sent text; r public.nps_respostas%ROWTYPE; v_cred integer := 0;
BEGIN
  IF p_nota < 0 OR p_nota > 10 THEN RAISE EXCEPTION 'Nota inválida'; END IF;
  v_sent := CASE WHEN p_nota <= 6 THEN 'detrator' WHEN p_nota <= 8 THEN 'neutro' ELSE 'promotor' END;
  UPDATE public.nps_respostas
     SET nota = p_nota, comentario = NULLIF(p_comentario, ''), sentimento = v_sent, respondido_em = now()
   WHERE token = p_token AND respondido_em IS NULL
   RETURNING * INTO r;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'credito_cents', 0); END IF;
  IF r.cliente_id IS NOT NULL THEN
    SELECT coalesce((settings->'pesquisa'->>'credito_cents')::int, 1000) INTO v_cred FROM public.tenants WHERE id = r.tenant_id;
    IF v_cred > 0 THEN
      INSERT INTO public.credito_movimentos (tenant_id, cliente_id, tipo, valor, motivo)
      VALUES (r.tenant_id, r.cliente_id, 'entrada', v_cred, 'Agradecimento pela pesquisa de satisfação');
    END IF;
  END IF;
  RETURN jsonb_build_object('ok', true, 'credito_cents', CASE WHEN r.cliente_id IS NULL THEN 0 ELSE v_cred END);
END $$;
GRANT EXECUTE ON FUNCTION public.responder_nps_v2(uuid, integer, text) TO anon, authenticated;

-- Atualiza só o comentário (passo "Quer contar o motivo?"), uma vez, logo após a nota.
CREATE OR REPLACE FUNCTION public.comentar_nps(p_token uuid, p_comentario text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.nps_respostas SET comentario = NULLIF(left(p_comentario, 1000), '')
   WHERE token = p_token AND respondido_em IS NOT NULL AND respondido_em > now() - interval '30 minutes' AND comentario IS NULL;
  RETURN FOUND;
END $$;
GRANT EXECUTE ON FUNCTION public.comentar_nps(uuid, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.sair_da_lista_nps(p_token uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.clientes c SET aceita_marketing = false
    FROM public.nps_respostas n
   WHERE n.token = p_token AND n.cliente_id = c.id AND c.tenant_id = n.tenant_id;
  RETURN FOUND;
END $$;
GRANT EXECUTE ON FUNCTION public.sair_da_lista_nps(uuid) TO anon, authenticated;
