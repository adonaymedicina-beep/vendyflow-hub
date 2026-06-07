
CREATE OR REPLACE FUNCTION public.create_tenant_for_signup(
  _store_name text,
  _document text,
  _plan text,
  _segments text[],
  _address jsonb,
  _email text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _tenant_id uuid;
  _slug text;
  _base_slug text;
  _suffix int := 0;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  -- Bloquear se já tem tenant
  IF EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = _uid) THEN
    RAISE EXCEPTION 'Usuário já possui uma loja vinculada';
  END IF;

  -- Slug a partir do nome
  _base_slug := regexp_replace(lower(unaccent(_store_name)), '[^a-z0-9]+', '-', 'g');
  _base_slug := regexp_replace(_base_slug, '(^-+|-+$)', '', 'g');
  IF _base_slug = '' OR _base_slug IS NULL THEN
    _base_slug := 'loja-' || substring(_uid::text, 1, 8);
  END IF;
  _slug := _base_slug;
  WHILE EXISTS (SELECT 1 FROM public.tenants WHERE slug = _slug) LOOP
    _suffix := _suffix + 1;
    _slug := _base_slug || '-' || _suffix;
  END LOOP;

  INSERT INTO public.tenants (store_name, slug, document, plan, status, address, settings, trial_ends_at)
  VALUES (
    _store_name,
    _slug,
    _document,
    'trial',
    'trial',
    _address,
    jsonb_build_object('selected_plan', _plan, 'segments', _segments, 'signup_email', _email),
    now() + interval '7 days'
  )
  RETURNING id INTO _tenant_id;

  INSERT INTO public.tenant_members (tenant_id, user_id, role, nome, ativo)
  VALUES (_tenant_id, _uid, 'admin', _store_name, true);

  -- Loja principal
  INSERT INTO public.lojas (tenant_id, nome, slug, is_principal, ativa)
  VALUES (_tenant_id, _store_name, _slug, true, true)
  ON CONFLICT DO NOTHING;

  RETURN _tenant_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_tenant_for_signup(text, text, text, text[], jsonb, text) TO authenticated;
