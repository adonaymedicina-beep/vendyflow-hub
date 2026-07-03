
-- 1) Recriar fn_bootstrap_tenant_defaults resiliente
CREATE OR REPLACE FUNCTION public.fn_bootstrap_tenant_defaults(_tenant_id uuid, _loja_id uuid DEFAULT NULL::uuid, _store_name text DEFAULT 'Loja'::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _loja uuid := _loja_id;
  _slug text;
  _report jsonb := '{}'::jsonb;
BEGIN
  IF _tenant_id IS NULL THEN
    RAISE EXCEPTION 'tenant_id obrigatório';
  END IF;

  IF _loja IS NULL THEN
    SELECT id INTO _loja FROM public.lojas
    WHERE tenant_id = _tenant_id AND is_principal = true
    LIMIT 1;
    IF _loja IS NULL THEN
      SELECT id INTO _loja FROM public.lojas
      WHERE tenant_id = _tenant_id ORDER BY created_at LIMIT 1;
    END IF;
  END IF;

  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.crm_funil_etapas WHERE tenant_id = _tenant_id) THEN
      INSERT INTO public.crm_funil_etapas (tenant_id, nome, ordem, cor) VALUES
        (_tenant_id, 'Novo Lead',      1, '#4F3EF5'),
        (_tenant_id, 'Em Atendimento', 2, '#F59E0B'),
        (_tenant_id, 'Negociação',     3, '#8B5CF6'),
        (_tenant_id, 'Ganhou',         4, '#10B981'),
        (_tenant_id, 'Perdeu',         5, '#EF4444');
      _report := _report || jsonb_build_object('crm_funil_etapas', 5);
    END IF;
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('crm_funil_etapas_erro', SQLERRM); END;

  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.funil_etapas WHERE tenant_id = _tenant_id) THEN
      INSERT INTO public.funil_etapas (tenant_id, nome, ordem) VALUES
        (_tenant_id, 'Prospecção', 1),
        (_tenant_id, 'Contato',    2),
        (_tenant_id, 'Proposta',   3),
        (_tenant_id, 'Fechamento', 4);
      _report := _report || jsonb_build_object('funil_etapas', 4);
    END IF;
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('funil_etapas_erro', SQLERRM); END;

  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.categorias WHERE tenant_id = _tenant_id) THEN
      INSERT INTO public.categorias (tenant_id, nome) VALUES
        (_tenant_id, 'Geral'),
        (_tenant_id, 'Promoção');
      _report := _report || jsonb_build_object('categorias', 2);
    END IF;
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('categorias_erro', SQLERRM); END;

  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.automacoes WHERE tenant_id = _tenant_id) THEN
      INSERT INTO public.automacoes (tenant_id, nome, gatilho, mensagem, ativa, delay_dias) VALUES
        (_tenant_id, 'Boas-vindas',      'cliente_novo', 'Olá {nome}! Seja bem-vindo(a) à ' || _store_name, true, 0),
        (_tenant_id, 'Aniversário',      'aniversario',  'Feliz aniversário, {nome}! Aproveite 10% OFF hoje.', true, 0),
        (_tenant_id, 'Pós-venda 3 dias', 'pos_venda',    'Oi {nome}! Como foi sua experiência? Adoraríamos seu feedback.', true, 3);
      _report := _report || jsonb_build_object('automacoes', 3);
    END IF;
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('automacoes_erro', SQLERRM); END;

  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.metas_parametros WHERE tenant_id = _tenant_id) THEN
      INSERT INTO public.metas_parametros (tenant_id, margem_lucro, margem_seguranca)
      VALUES (_tenant_id, 25.00, 10.00);
      _report := _report || jsonb_build_object('metas_parametros', 1);
    END IF;
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('metas_parametros_erro', SQLERRM); END;

  BEGIN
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
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('custos_erro', SQLERRM); END;

  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.role_discount_limits WHERE tenant_id = _tenant_id) THEN
      INSERT INTO public.role_discount_limits (tenant_id, role, desconto_max_percentual, exige_aprovacao) VALUES
        (_tenant_id, 'admin',     100, false),
        (_tenant_id, 'gerente',    30, false),
        (_tenant_id, 'vendedor',   10, true);
      _report := _report || jsonb_build_object('role_discount_limits', 3);
    END IF;
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('role_discount_limits_erro', SQLERRM); END;

  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.loja_funcionamento WHERE tenant_id = _tenant_id) THEN
      INSERT INTO public.loja_funcionamento (tenant_id, dia_semana, ativo, peso)
      SELECT _tenant_id, d, CASE WHEN d = 0 THEN false ELSE true END, 1.0
      FROM generate_series(0,6) d;
      _report := _report || jsonb_build_object('loja_funcionamento', 7);
    END IF;
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('loja_funcionamento_erro', SQLERRM); END;

  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.financeiro_taxas_maquininhas WHERE tenant_id = _tenant_id) THEN
      INSERT INTO public.financeiro_taxas_maquininhas (tenant_id, nome_maquininha, metodo, parcelas, taxa_porcentagem, taxa_fixa_centavos, prazo_recebimento_dias, ativo) VALUES
        (_tenant_id, 'Padrão', 'pix',              1, 0.99, 0,  1, true),
        (_tenant_id, 'Padrão', 'debito',           1, 1.99, 0,  1, true),
        (_tenant_id, 'Padrão', 'credito_avista',   1, 3.19, 0, 30, true),
        (_tenant_id, 'Padrão', 'credito_parcelado',2, 4.29, 0, 30, true);
      _report := _report || jsonb_build_object('financeiro_taxas_maquininhas', 4);
    END IF;
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('financeiro_taxas_maquininhas_erro', SQLERRM); END;

  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.configuracoes_fidelidade WHERE tenant_id = _tenant_id) THEN
      INSERT INTO public.configuracoes_fidelidade (tenant_id, loja_id, modo_fidelidade, pontos_por_real, cashback_percentual, validade_dias)
      VALUES (_tenant_id, _loja, 'pontos', 1.0, 5.0, 365);
      _report := _report || jsonb_build_object('configuracoes_fidelidade', 1);
    END IF;
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('configuracoes_fidelidade_erro', SQLERRM); END;

  BEGIN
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
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('catalogo_config_erro', SQLERRM); END;

  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.configuracoes_nps WHERE tenant_id = _tenant_id) THEN
      INSERT INTO public.configuracoes_nps (tenant_id) VALUES (_tenant_id);
      _report := _report || jsonb_build_object('configuracoes_nps', 1);
    END IF;
  EXCEPTION WHEN OTHERS THEN _report := _report || jsonb_build_object('configuracoes_nps_erro', SQLERRM); END;

  RETURN _report;
END;
$function$;

-- 2) Deduplicar e travar tabela custos
DELETE FROM public.custos a USING public.custos b
WHERE a.tenant_id = b.tenant_id AND a.nome = b.nome AND a.tipo = b.tipo AND a.ctid > b.ctid;

ALTER TABLE public.custos DROP CONSTRAINT IF EXISTS custos_tenant_nome_tipo_unique;
ALTER TABLE public.custos ADD CONSTRAINT custos_tenant_nome_tipo_unique UNIQUE (tenant_id, nome, tipo);

-- 3) Restringir criação direta de tenants
DROP POLICY IF EXISTS "Users can create their first tenant" ON public.tenants;

-- 4) Corrigir rate limit para usuários não autenticados
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, int, int) TO anon;

-- 5) Função de sincronização de plano
CREATE OR REPLACE FUNCTION public.fn_sync_tenant_plan(_tenant_id uuid, _plan text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _canonical text;
BEGIN
  _canonical := CASE lower(_plan)
    WHEN 'starter' THEN 'starter'
    WHEN 'pro' THEN 'profissional'
    WHEN 'profissional' THEN 'profissional'
    WHEN 'emp' THEN 'empresarial'
    WHEN 'empresarial' THEN 'empresarial'
    ELSE NULL END;
  IF _canonical IS NULL OR _tenant_id IS NULL THEN RETURN; END IF;
  UPDATE public.tenants SET plan = _canonical, status = 'active' WHERE id = _tenant_id;
END $$;

REVOKE ALL ON FUNCTION public.fn_sync_tenant_plan(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_sync_tenant_plan(uuid, text) TO service_role;

-- 6) Backfill final
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT id, store_name FROM public.tenants LOOP
    BEGIN
      PERFORM public.fn_bootstrap_tenant_defaults(t.id, NULL, COALESCE(t.store_name, 'Loja'));
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Falha bootstrap tenant %: %', t.id, SQLERRM;
    END;
  END LOOP;
END $$;
