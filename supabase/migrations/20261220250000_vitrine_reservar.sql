-- Reserva pública pela vitrine (48 h). A peça sai do estoque disponível; o prazo vencido devolve (fn_expirar_reservas).
CREATE OR REPLACE FUNCTION public.vitrine_reservar(p_slug text, p_produto uuid, p_tamanho text, p_nome text, p_telefone text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record; v_var uuid; v_tel text := regexp_replace(coalesce(p_telefone,''), '\D', '', 'g'); v_res jsonb; v_ativas integer;
BEGIN
  IF length(trim(coalesce(p_nome,''))) < 2 OR length(p_nome) > 80 THEN RETURN jsonb_build_object('ok', false, 'erro', 'Informe seu nome'); END IF;
  IF length(v_tel) < 10 OR length(v_tel) > 13 THEN RETURN jsonb_build_object('ok', false, 'erro', 'Informe um WhatsApp válido com DDD'); END IF;
  SELECT * INTO c FROM catalogo_config WHERE slug = lower(p_slug) AND ativo = true LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'erro', 'Vitrine indisponível'); END IF;
  IF NOT EXISTS (SELECT 1 FROM produtos p WHERE p.id = p_produto AND p.tenant_id = c.tenant_id AND p.ativo AND p.vitrine_ativa) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'Peça não está na vitrine');
  END IF;
  SELECT count(*) INTO v_ativas FROM reservas_pecas WHERE tenant_id = c.tenant_id AND cliente_telefone = v_tel AND origem = 'vitrine' AND status = 'ativa' AND expira_em > now();
  IF v_ativas >= 3 THEN RETURN jsonb_build_object('ok', false, 'erro', 'Você já tem 3 reservas em aberto'); END IF;
  SELECT pv.id INTO v_var FROM produto_variantes pv
   WHERE pv.produto_id = p_produto AND pv.tenant_id = c.tenant_id AND pv.ativo AND pv.estoque > 0
     AND (p_tamanho IS NULL OR p_tamanho = '' OR pv.tamanho = p_tamanho)
   ORDER BY pv.estoque DESC LIMIT 1;
  IF v_var IS NULL THEN RETURN jsonb_build_object('ok', false, 'erro', 'Sem estoque neste tamanho'); END IF;
  v_res := fn_reservar_peca_core(c.tenant_id, c.loja_id, v_var, NULL, trim(p_nome), v_tel, 1, 0, 48, 'vitrine', 'Reserva pela vitrine online', NULL);
  RETURN v_res;
END $$;
GRANT EXECUTE ON FUNCTION public.vitrine_reservar(text, uuid, text, text, text) TO anon, authenticated;
