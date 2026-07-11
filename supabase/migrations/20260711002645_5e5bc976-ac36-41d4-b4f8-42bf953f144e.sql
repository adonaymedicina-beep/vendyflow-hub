CREATE OR REPLACE FUNCTION public.create_tenant_for_signup(
  _store_name text, _document text, _plan text,
  _segments text[], _address jsonb, _email text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _tenant_id uuid;
  _loja_id uuid;
  _slug text;
  _base_slug text;
  _suffix int := 0;
  _start_trial boolean := COALESCE((_address ->> 'start_trial')::boolean, true);
  _address_clean jsonb := COALESCE(_address, '{}'::jsonb) - 'start_trial';
  _canonical_plan text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  IF EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = _uid) THEN
    RAISE EXCEPTION 'Usuário já possui uma loja vinculada';
  END IF;

  _canonical_plan := CASE lower(COALESCE(_plan, 'profissional'))
    WHEN 'starter' THEN 'starter'
    WHEN 'pro' THEN 'profissional'
    WHEN 'profissional' THEN 'profissional'
    WHEN 'emp' THEN 'empresarial'
    WHEN 'empresarial' THEN 'empresarial'
    ELSE 'profissional'
  END;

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
    CASE WHEN _start_trial THEN 'trial' ELSE _canonical_plan END,
    CASE WHEN _start_trial THEN 'trial' ELSE 'suspended' END,
    _address_clean,
    jsonb_build_object(
      'selected_plan', _canonical_plan,
      'segments', _segments,
      'signup_email', _email,
      'signup_mode', CASE WHEN _start_trial THEN 'trial' ELSE 'pagar' END,
      'payment_required', NOT _start_trial
    ),
    CASE WHEN _start_trial THEN now() + interval '7 days' ELSE NULL END
  ) RETURNING id INTO _tenant_id;

  INSERT INTO public.tenant_members (tenant_id, user_id, role, nome, ativo)
  VALUES (_tenant_id, _uid, 'admin', _store_name, true);

  INSERT INTO public.lojas (tenant_id, nome, slug, is_principal, ativa)
  VALUES (_tenant_id, _store_name, _slug, true, true)
  RETURNING id INTO _loja_id;

  BEGIN
    PERFORM public.fn_bootstrap_tenant_defaults(_tenant_id, _loja_id, _store_name);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'bootstrap defaults falhou: %', SQLERRM;
  END;

  RETURN _tenant_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_tenant_for_signup(text, text, text, text[], jsonb, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_tenant_for_signup(text, text, text, text[], jsonb, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_tenant_for_signup(text, text, text, text[], jsonb, text) TO service_role;