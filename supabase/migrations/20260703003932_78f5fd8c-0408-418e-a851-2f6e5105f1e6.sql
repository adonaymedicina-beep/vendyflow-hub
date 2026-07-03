
-- ============================================================
-- AUDITORIA E BOOTSTRAP DE TENANTS
-- Garante que novos cadastros recebam TODOS os defaults do sistema
-- e permite auditar tenants existentes.
-- ============================================================

-- 1) Função de bootstrap idempotente
CREATE OR REPLACE FUNCTION public.fn_bootstrap_tenant_defaults(
  _tenant_id uuid,
  _loja_id   uuid DEFAULT NULL,
  _store_name text DEFAULT 'Loja'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _loja uuid := _loja_id;
  _slug text;
  _report jsonb := '{}'::jsonb;
BEGIN
  IF _tenant_id IS NULL THEN
    RAISE EXCEPTION 'tenant_id obrigatório';
  END IF;

  -- resolve loja principal se não informada
  IF _loja IS NULL THEN
    SELECT id INTO _loja FROM public.lojas
    WHERE tenant_id = _tenant_id AND is_principal = true
    LIMIT 1;
    IF _loja IS NULL THEN
      SELECT id INTO _loja FROM public.lojas
      WHERE tenant_id = _tenant_id ORDER BY created_at LIMIT 1;
    END IF;
  END IF;

  -- Funil CRM (Kanban)
  IF NOT EXISTS (SELECT 1 FROM public.crm_funil_etapas WHERE tenant_id = _tenant_id) THEN
    INSERT INTO public.crm_funil_etapas (tenant_id, nome, ordem, cor) VALUES
      (_tenant_id, 'Novo Lead',      1, '#4F3EF5'),
      (_tenant_id, 'Em Atendimento', 2, '#F59E0B'),
      (_tenant_id, 'Negociação',     3, '#8B5CF6'),
      (_tenant_id, 'Ganhou',         4, '#10B981'),
      (_tenant_id, 'Perdeu',         5, '#EF4444');
    _report := _report || jsonb_build_object('crm_funil_etapas', 5);
  END IF;

  -- Funil de vendas legado
  IF NOT EXISTS (SELECT 1 FROM public.funil_etapas WHERE tenant_id = _tenant_id) THEN
    INSERT INTO public.funil_etapas (tenant_id, nome, ordem) VALUES
      (_tenant_id, 'Prospecção', 1),
      (_tenant_id, 'Contato',    2),
      (_tenant_id, 'Proposta',   3),
      (_tenant_id, 'Fechamento', 4);
    _report := _report || jsonb_build_object('funil_etapas', 4);
  END IF;

  -- Categorias base
  IF NOT EXISTS (SELECT 1 FROM public.categorias WHERE tenant_id = _tenant_id) THEN
    INSERT INTO public.categorias (tenant_id, nome) VALUES
      (_tenant_id, 'Geral'),
      (_tenant_id, 'Promoção');
    _report := _report || jsonb_build_object('categorias', 2);
  END IF;

  -- Automações padrão (24 templates resumidos aqui em 8 essenciais)
  IF NOT EXISTS (SELECT 1 FROM public.automacoes WHERE tenant_id = _tenant_id) THEN
    INSERT INTO public.automacoes (tenant_id, nome, gatilho, mensagem, ativa, delay_dias) VALUES
      (_tenant_id, 'Boas-vindas',        'cliente_novo',       'Olá {nome}! Seja bem-vindo(a) à ' || _store_name || ' 💜', true, 0),
      (_tenant_id, 'Aniversário',        'aniversario',        'Feliz aniversário, {nome}! 🎉 Aproveite 10% OFF hoje.', true, 0),
      (_tenant_id, 'Pós-venda 3 dias',   'pos_venda',          'Oi {nome}! Como foi sua experiência? Adoraríamos seu feedback ⭐', true, 3),
      (_tenant_id, 'Reativação 30 dias', 'inativo_30d',        'Sentimos sua falta, {nome}! Temos novidades esperando por você.', true, 30),
      (_tenant_id, 'Reativação 60 dias', 'inativo_60d',        'Que tal um cupom especial de 15%, {nome}? Volte para nos visitar!', true, 60),
      (_tenant_id, 'Carrinho abandonado','carrinho_abandonado','{nome}, você esqueceu itens no carrinho. Finalize agora!', true, 0),
      (_tenant_id, 'Cobrança amigável',  'boleto_vencendo',    'Oi {nome}, seu boleto vence amanhã. Precisa de ajuda?', true, 0),
      (_tenant_id, 'NPS pós-venda',      'nps',                'Oi {nome}! De 0 a 10, o quanto recomendaria nossa loja?', true, 7);
    _report := _report || jsonb_build_object('automacoes', 8);
  END IF;

  -- Parâmetros de metas
  IF NOT EXISTS (SELECT 1 FROM public.metas_parametros WHERE tenant_id = _tenant_id) THEN
    INSERT INTO public.metas_parametros (tenant_id, margem_lucro, margem_seguranca)
    VALUES (_tenant_id, 25.00, 10.00);
    _report := _report || jsonb_build_object('metas_parametros', 1);
  END IF;

  -- Custos base
  IF NOT EXISTS (SELECT 1 FROM public.custos WHERE tenant_id = _tenant_id) THEN
    INSERT INTO public.custos (tenant_id, nome, tipo, valor, ordem, ativo) VALUES
      (_tenant_id, 'Aluguel',           'fixo',     0, 1, true),
      (_tenant_id, 'Salários',          'fixo',     0, 2, true),
      (_tenant_id, 'Energia',           'fixo',     0, 3, true),
      (_tenant_id, 'Internet/Telefone', 'fixo',     0, 4, true),
      (_tenant_id, 'Contador',          'fixo',     0, 5, true),
      (_tenant_id, 'Marketing',         'fixo',     0, 6, true),
      (_tenant_id, 'Outros fixos',      'fixo',     0, 7, true),
      (_tenant_id, 'Taxa cartão',       'variavel', 3.5, 1, true),
      (_tenant_id, 'Imposto Simples',   'variavel', 6.0, 2, true),
      (_tenant_id, 'CMV médio',         'cmv',      45.0, 1, true);
    _report := _report || jsonb_build_object('custos', 10);
  END IF;

  -- Limites de desconto por role
  IF NOT EXISTS (SELECT 1 FROM public.role_discount_limits WHERE tenant_id = _tenant_id) THEN
    INSERT INTO public.role_discount_limits (tenant_id, role, desconto_max_percentual, exige_aprovacao) VALUES
      (_tenant_id, 'admin',     100, false),
      (_tenant_id, 'gerente',    30, false),
      (_tenant_id, 'vendedor',   10, true);
    _report := _report || jsonb_build_object('role_discount_limits', 3);
  END IF;

  -- Horário de funcionamento (7 dias)
  IF NOT EXISTS (SELECT 1 FROM public.loja_funcionamento WHERE tenant_id = _tenant_id) THEN
    INSERT INTO public.loja_funcionamento (tenant_id, dia_semana, ativo, peso)
    SELECT _tenant_id, d, CASE WHEN d = 0 THEN false ELSE true END, 1.0
    FROM generate_series(0,6) d;
    _report := _report || jsonb_build_object('loja_funcionamento', 7);
  END IF;

  -- Taxas maquininhas padrão
  IF NOT EXISTS (SELECT 1 FROM public.financeiro_taxas_maquininhas WHERE tenant_id = _tenant_id) THEN
    INSERT INTO public.financeiro_taxas_maquininhas (tenant_id, nome_maquininha, metodo, parcelas, taxa_porcentagem, taxa_fixa_centavos, prazo_recebimento_dias, ativo) VALUES
      (_tenant_id, 'Padrão', 'pix',              1, 0.99, 0,  1, true),
      (_tenant_id, 'Padrão', 'debito',           1, 1.99, 0,  1, true),
      (_tenant_id, 'Padrão', 'credito_avista',   1, 3.19, 0, 30, true),
      (_tenant_id, 'Padrão', 'credito_parcelado',2, 4.29, 0, 30, true);
    _report := _report || jsonb_build_object('financeiro_taxas_maquininhas', 4);
  END IF;

  -- Fidelidade
  IF NOT EXISTS (SELECT 1 FROM public.configuracoes_fidelidade WHERE tenant_id = _tenant_id) THEN
    INSERT INTO public.configuracoes_fidelidade (tenant_id, loja_id, modo_fidelidade, pontos_por_real, cashback_percentual, validade_dias)
    VALUES (_tenant_id, _loja, 'pontos', 1.0, 5.0, 365);
    _report := _report || jsonb_build_object('configuracoes_fidelidade', 1);
  END IF;

  -- Catálogo público
  IF _loja IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.catalogo_config WHERE tenant_id = _tenant_id) THEN
    _slug := regexp_replace(lower(unaccent(_store_name)), '[^a-z0-9]+', '-', 'g');
    _slug := regexp_replace(_slug, '(^-+|-+$)', '', 'g');
    IF _slug = '' THEN _slug := 'loja-' || substring(_tenant_id::text,1,8); END IF;
    WHILE EXISTS (SELECT 1 FROM public.catalogo_config WHERE slug = _slug) LOOP
      _slug := _slug || '-' || substring(md5(random()::text),1,4);
    END LOOP;
    INSERT INTO public.catalogo_config (tenant_id, loja_id, slug, ativo, titulo, cor_primaria, mostrar_preco)
    VALUES (_tenant_id, _loja, _slug, false, _store_name, '#4F3EF5', true);
    _report := _report || jsonb_build_object('catalogo_config', 1);
  END IF;

  -- NPS
  IF NOT EXISTS (SELECT 1 FROM public.configuracoes_nps WHERE tenant_id = _tenant_id) THEN
    BEGIN
      INSERT INTO public.configuracoes_nps (tenant_id) VALUES (_tenant_id);
      _report := _report || jsonb_build_object('configuracoes_nps', 1);
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
  END IF;

  RETURN _report;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_bootstrap_tenant_defaults(uuid,uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_bootstrap_tenant_defaults(uuid,uuid,text) TO service_role;

-- 2) Atualizar create_tenant_for_signup para chamar bootstrap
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
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  IF EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = _uid) THEN
    RAISE EXCEPTION 'Usuário já possui uma loja vinculada';
  END IF;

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
    _store_name, _slug, _document, 'trial', 'trial', _address,
    jsonb_build_object('selected_plan', _plan, 'segments', _segments, 'signup_email', _email),
    now() + interval '7 days'
  ) RETURNING id INTO _tenant_id;

  INSERT INTO public.tenant_members (tenant_id, user_id, role, nome, ativo)
  VALUES (_tenant_id, _uid, 'admin', _store_name, true);

  INSERT INTO public.lojas (tenant_id, nome, slug, is_principal, ativa)
  VALUES (_tenant_id, _store_name, _slug, true, true)
  RETURNING id INTO _loja_id;

  -- Bootstrap defaults (não bloqueia signup se falhar)
  BEGIN
    PERFORM public.fn_bootstrap_tenant_defaults(_tenant_id, _loja_id, _store_name);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'bootstrap defaults falhou: %', SQLERRM;
  END;

  RETURN _tenant_id;
END;
$$;

-- 3) Função de auditoria por tenant
CREATE OR REPLACE FUNCTION public.fn_auditar_tenant(_tenant_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  _r jsonb := '{}'::jsonb;
BEGIN
  _r := _r || jsonb_build_object('tenant_id', _tenant_id);
  _r := _r || jsonb_build_object('lojas',                        (SELECT count(*) FROM lojas                        WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('tenant_members',               (SELECT count(*) FROM tenant_members               WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('crm_funil_etapas',             (SELECT count(*) FROM crm_funil_etapas             WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('funil_etapas',                 (SELECT count(*) FROM funil_etapas                 WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('categorias',                   (SELECT count(*) FROM categorias                   WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('automacoes',                   (SELECT count(*) FROM automacoes                   WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('metas_parametros',             (SELECT count(*) FROM metas_parametros             WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('custos',                       (SELECT count(*) FROM custos                       WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('role_discount_limits',         (SELECT count(*) FROM role_discount_limits         WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('loja_funcionamento',           (SELECT count(*) FROM loja_funcionamento           WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('financeiro_taxas_maquininhas', (SELECT count(*) FROM financeiro_taxas_maquininhas WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('configuracoes_fidelidade',     (SELECT count(*) FROM configuracoes_fidelidade     WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('catalogo_config',              (SELECT count(*) FROM catalogo_config              WHERE tenant_id=_tenant_id));
  _r := _r || jsonb_build_object('configuracoes_nps',            (SELECT count(*) FROM configuracoes_nps            WHERE tenant_id=_tenant_id));
  RETURN _r;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_auditar_tenant(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_auditar_tenant(uuid) TO authenticated, service_role;

-- 4) Auditoria consolidada de todos os tenants (só admins)
CREATE OR REPLACE FUNCTION public.fn_auditar_todos_tenants()
RETURNS TABLE(
  tenant_id uuid, store_name text, status text, plan text,
  faltando text[], relatorio jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = _uid) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  RETURN QUERY
  SELECT
    t.id, t.store_name, t.status, t.plan,
    ARRAY(
      SELECT k FROM jsonb_each_text(public.fn_auditar_tenant(t.id)) AS x(k,v)
      WHERE k NOT IN ('tenant_id') AND v = '0'
    ) AS faltando,
    public.fn_auditar_tenant(t.id) AS relatorio
  FROM public.tenants t
  ORDER BY t.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_auditar_todos_tenants() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_auditar_todos_tenants() TO authenticated, service_role;

-- 5) Backfill: rodar bootstrap para todos os tenants existentes
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT id, store_name FROM public.tenants LOOP
    BEGIN
      PERFORM public.fn_bootstrap_tenant_defaults(r.id, NULL, COALESCE(r.store_name,'Loja'));
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'bootstrap % falhou: %', r.id, SQLERRM;
    END;
  END LOOP;
END $$;
