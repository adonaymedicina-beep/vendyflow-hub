
-- 1. Enforce produtos limit
CREATE OR REPLACE FUNCTION public.fn_enforce_produtos_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _limit integer;
  _count integer;
BEGIN
  _limit := public.get_feature_limit(NEW.tenant_id, 'produtos_limit');
  -- NULL or -1 => unlimited
  IF _limit IS NULL OR _limit < 0 THEN
    RETURN NEW;
  END IF;
  SELECT COUNT(*) INTO _count FROM public.produtos WHERE tenant_id = NEW.tenant_id;
  IF _count >= _limit THEN
    RAISE EXCEPTION 'Limite de produtos do plano atingido (%). Faça upgrade para cadastrar mais.', _limit
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_produtos_limit ON public.produtos;
CREATE TRIGGER trg_enforce_produtos_limit
BEFORE INSERT ON public.produtos
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_produtos_limit();

-- 2. Enforce tenant_members (usuários) limit
CREATE OR REPLACE FUNCTION public.fn_enforce_usuarios_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _limit integer;
  _count integer;
BEGIN
  _limit := public.get_feature_limit(NEW.tenant_id, 'usuarios_limit');
  IF _limit IS NULL OR _limit < 0 THEN
    RETURN NEW;
  END IF;
  SELECT COUNT(*) INTO _count FROM public.tenant_members WHERE tenant_id = NEW.tenant_id;
  IF _count >= _limit THEN
    RAISE EXCEPTION 'Limite de usuários do plano atingido (%). Faça upgrade para adicionar mais membros.', _limit
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_usuarios_limit ON public.tenant_members;
CREATE TRIGGER trg_enforce_usuarios_limit
BEFORE INSERT ON public.tenant_members
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_usuarios_limit();

-- 3. Add plan check to disparar_campanha
CREATE OR REPLACE FUNCTION public.disparar_campanha(_tenant_id uuid, _segmento text, _mensagem text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = public
AS $function$
DECLARE
  _count integer := 0;
BEGIN
  IF NOT public.check_feature(_tenant_id, 'campanhas') THEN
    RAISE EXCEPTION 'Feature Campanhas não habilitada no seu plano. Faça upgrade para disparar campanhas.';
  END IF;

  INSERT INTO public.fila_mensagens (tenant_id, cliente_id, telefone, mensagem)
  SELECT
    _tenant_id,
    id,
    whatsapp,
    REPLACE(_mensagem, '{nome}', nome)
  FROM public.clientes
  WHERE tenant_id = _tenant_id
  AND ativo = true
  AND (
    (_segmento = 'todos') OR
    (_segmento = 'vip' AND score >= 80) OR
    (_segmento = 'inativos' AND ultima_compra < (now() - interval '60 days'))
  );

  GET DIAGNOSTICS _count = ROW_COUNT;

  RETURN jsonb_build_object('ok', true, 'mensagens_agendadas', _count);
END;
$function$;
