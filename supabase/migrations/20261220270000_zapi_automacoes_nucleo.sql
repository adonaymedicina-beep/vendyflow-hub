-- Núcleo Z-API + Automações (aplicado em produção como "zapi_automacoes_nucleo").
ALTER TABLE public.fila_mensagens
  ADD COLUMN IF NOT EXISTS erro text,
  ADD COLUMN IF NOT EXISTS zaap_id text,
  ADD COLUMN IF NOT EXISTS message_id text,
  ADD COLUMN IF NOT EXISTS entrega text,
  ADD COLUMN IF NOT EXISTS entregue_em timestamptz,
  ADD COLUMN IF NOT EXISTS lido_em timestamptz,
  ADD COLUMN IF NOT EXISTS processando_em timestamptz;
CREATE INDEX IF NOT EXISTS idx_fila_message_id ON public.fila_mensagens (message_id) WHERE message_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_fila_zaap_id ON public.fila_mensagens (zaap_id) WHERE zaap_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_fila_tenant_recentes ON public.fila_mensagens (tenant_id, created_at DESC);

ALTER TABLE public.nps_respostas ALTER COLUMN nota DROP NOT NULL;
ALTER TABLE public.nps_respostas DROP CONSTRAINT IF EXISTS nps_respostas_nota_check;
ALTER TABLE public.nps_respostas ADD CONSTRAINT nps_respostas_nota_check CHECK (nota IS NULL OR (nota >= 0 AND nota <= 10));

ALTER TABLE public.configuracoes_zapi
  ADD COLUMN IF NOT EXISTS conectado boolean,
  ADD COLUMN IF NOT EXISTS status_checado_em timestamptz,
  ADD COLUMN IF NOT EXISTS status_detalhe text;

-- Credenciais deixam de ser legíveis pelo navegador (só servidor/service_role).
DROP POLICY IF EXISTS isolamento_tenant ON public.configuracoes_zapi;
DROP POLICY IF EXISTS zapi_select_tenant ON public.configuracoes_zapi;
CREATE POLICY zapi_select_tenant ON public.configuracoes_zapi FOR SELECT TO authenticated USING (tenant_id = public.my_tenant_id());
REVOKE ALL ON public.configuracoes_zapi FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, tenant_id, loja_id, instance_id, numero_whatsapp, is_active, ia_ativa, modo, conectado, status_checado_em, status_detalhe, created_at, updated_at)
  ON public.configuracoes_zapi TO authenticated;

CREATE OR REPLACE FUNCTION public.fn_proximo_horario_envio(_ts timestamptz, _tenant uuid)
RETURNS timestamptz LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE l timestamp := _ts AT TIME ZONE 'America/Sao_Paulo'; s jsonb; i int; f int;
BEGIN
  SELECT settings->'envio' INTO s FROM public.tenants WHERE id = _tenant;
  i := coalesce((s->>'inicio')::int, 8); f := coalesce((s->>'fim')::int, 20);
  IF extract(hour FROM l) < i THEN l := date_trunc('day', l) + make_interval(hours => i);
  ELSIF extract(hour FROM l) >= f THEN l := date_trunc('day', l) + interval '1 day' + make_interval(hours => i);
  END IF;
  RETURN l AT TIME ZONE 'America/Sao_Paulo';
END $$;

CREATE OR REPLACE FUNCTION public.fn_enfileirar_simples(_tenant uuid, _cliente uuid, _tel text, _msg text, _prio integer DEFAULT 1, _quando timestamptz DEFAULT now())
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tel text := public.fn_fmt_telefone(_tel);
BEGIN
  IF v_tel IS NULL OR coalesce(_msg,'') = '' OR NOT public.fn_tenant_tem_whatsapp(_tenant) THEN RETURN false; END IF;
  INSERT INTO public.fila_mensagens (tenant_id, cliente_id, telefone, mensagem, prioridade, status, agendado_para)
  VALUES (_tenant, _cliente, v_tel, _msg, _prio, 'pendente', public.fn_proximo_horario_envio(_quando, _tenant));
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.fn_enfileirar_auto(_tenant uuid, _auto uuid, _cliente uuid, _chave text, _gatilho text, _tpl text, _extra jsonb DEFAULT '{}'::jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record; v_loja text; v_msg text; v_extra jsonb := coalesce(_extra,'{}'::jsonb); v_cupom text; v_hoje integer; v_id uuid; v_resp boolean;
BEGIN
  SELECT nome, whatsapp, aceita_marketing INTO c FROM public.clientes WHERE id = _cliente AND tenant_id = _tenant;
  IF NOT FOUND OR NOT coalesce(c.aceita_marketing, true) OR public.fn_fmt_telefone(c.whatsapp) IS NULL THEN RETURN false; END IF;

  SELECT count(*) INTO v_hoje FROM public.automacao_envios WHERE tenant_id = _tenant AND created_at >= date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
  IF v_hoje >= coalesce((SELECT (settings->'envio'->>'limite_dia')::int FROM public.tenants WHERE id = _tenant), 200) THEN RETURN false; END IF;

  IF coalesce((SELECT (opcoes->>'pular_comprou_hoje')::boolean FROM public.automacoes WHERE id = _auto), false)
     AND EXISTS (SELECT 1 FROM public.vendas v WHERE v.tenant_id = _tenant AND v.cliente_id = _cliente AND v.status NOT IN ('cancelada','cancelado')
                 AND v.created_at >= date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo')
  THEN RETURN false; END IF;

  IF _gatilho NOT IN ('agradecimento_compra','encomenda_pronta','produto_disponivel','cupom_disponivel')
     AND EXISTS (SELECT 1 FROM public.automacao_envios e WHERE e.tenant_id = _tenant AND e.cliente_id = _cliente AND e.created_at > now() - interval '20 hours')
  THEN RETURN false; END IF;

  INSERT INTO public.automacao_envios (tenant_id, automacao_id, cliente_id, gatilho, chave)
  VALUES (_tenant, _auto, _cliente, _gatilho, _chave) ON CONFLICT (tenant_id, chave) DO NOTHING RETURNING id INTO v_id;
  IF v_id IS NULL THEN RETURN false; END IF;

  SELECT store_name INTO v_loja FROM public.tenants WHERE id = _tenant;
  IF (_tpl LIKE '%{cupom}%' OR _tpl LIKE '%{{cupom}}%') AND coalesce(v_extra->>'cupom','') = '' THEN
    v_cupom := public.fn_criar_cupom_pessoal(_tenant, _cliente);
    v_extra := v_extra || jsonb_build_object('cupom', coalesce(v_cupom, ''));
  END IF;
  v_msg := public.fn_render_msg(_tpl, c.nome, v_loja, v_extra);
  v_resp := coalesce((SELECT (opcoes->>'respeitar_horario')::boolean FROM public.automacoes WHERE id = _auto), true);
  INSERT INTO public.fila_mensagens (tenant_id, cliente_id, telefone, mensagem, prioridade, status, agendado_para, ignora_horario)
  VALUES (_tenant, _cliente, public.fn_fmt_telefone(c.whatsapp), v_msg, 0, 'pendente',
    CASE WHEN v_resp THEN public.fn_proximo_horario_envio(now(), _tenant) ELSE now() END, NOT v_resp);
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.fn_disparar_gatilho(_tenant uuid, _gatilho text, _cliente uuid, _chave text, _extra jsonb DEFAULT '{}'::jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a record;
BEGIN
  IF NOT public.fn_tenant_tem_whatsapp(_tenant) THEN RETURN false; END IF;
  SELECT id, mensagem INTO a FROM public.automacoes WHERE tenant_id = _tenant AND gatilho = _gatilho AND ativa AND coalesce(mensagem,'') <> '' LIMIT 1;
  IF NOT FOUND THEN RETURN false; END IF;
  RETURN public.fn_enfileirar_auto(_tenant, a.id, _cliente, _chave, _gatilho, a.mensagem, _extra);
END $$;

CREATE OR REPLACE FUNCTION public.fn_app_url() RETURNS text LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT coalesce((SELECT nullif(value,'') FROM public.system_settings WHERE key = 'app_url'), 'https://vendy360.com.br')
$$;

CREATE OR REPLACE FUNCTION public.fn_link_nps(_tenant uuid, _venda uuid, _cliente uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t uuid;
BEGIN
  SELECT token INTO t FROM public.nps_respostas WHERE tenant_id = _tenant AND venda_id = _venda LIMIT 1;
  IF t IS NULL THEN
    INSERT INTO public.nps_respostas (tenant_id, venda_id, cliente_id, nota) VALUES (_tenant, _venda, _cliente, NULL) RETURNING token INTO t;
  END IF;
  RETURN public.fn_app_url() || '/nps/' || t;
END $$;

CREATE OR REPLACE FUNCTION public.fn_link_csat(_tenant uuid, _venda uuid, _cliente uuid, _atendente uuid, _loja uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t text;
BEGIN
  SELECT token INTO t FROM public.csat_tokens WHERE tenant_id = _tenant AND contexto = 'venda:' || _venda LIMIT 1;
  IF t IS NULL THEN
    INSERT INTO public.csat_tokens (tenant_id, loja_id, cliente_id, atendente_id, canal, contexto, expira_em)
    VALUES (_tenant, _loja, _cliente, _atendente, 'whatsapp', 'venda:' || _venda, now() + interval '7 days') RETURNING token INTO t;
  END IF;
  RETURN public.fn_app_url() || '/csat/' || t;
END $$;

CREATE OR REPLACE FUNCTION public.fn_executar_automacoes()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a record; r record; n int; total int := 0; v_dias int; v_campo text; v_desde timestamptz; v_link text;
        v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  FOR a IN
    SELECT au.id, au.tenant_id, au.gatilho, au.mensagem, au.delay_dias, au.opcoes
    FROM public.automacoes au JOIN public.tenants t ON t.id = au.tenant_id
    WHERE au.ativa AND coalesce(au.mensagem,'') <> '' AND t.deleted_at IS NULL
      AND public.fn_tenant_tem_whatsapp(au.tenant_id)
  LOOP
    n := 0;
    -- Só eventos DEPOIS de o WhatsApp ser ativado: evita avalanche para clientes antigas.
    v_desde := coalesce((SELECT min(z.created_at) FROM public.configuracoes_zapi z WHERE z.tenant_id = a.tenant_id AND z.is_active), now());

    IF a.gatilho = 'agradecimento_compra' THEN
      v_dias := greatest(coalesce(a.delay_dias,0),0);
      FOR r IN SELECT v.id, v.cliente_id, coalesce(m.nome,'') AS vend FROM public.vendas v LEFT JOIN public.tenant_members m ON m.user_id = v.vendedor_id AND m.tenant_id = v.tenant_id
               WHERE v.tenant_id = a.tenant_id AND v.status = 'finalizada' AND v.cliente_id IS NOT NULL AND v.created_at >= v_desde
                 AND (v_dias > 0 OR v.created_at <= now() - interval '30 minutes')
                 AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN v_hoje - v_dias - 1 AND v_hoje - v_dias
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.cliente_id, 'agr:' || r.id, a.gatilho, a.mensagem, jsonb_build_object('vendedora', r.vend)) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'pos_venda' OR a.gatilho ~ '^pos_venda_[0-9]+$' THEN
      v_dias := CASE WHEN a.gatilho ~ '^pos_venda_[0-9]+$' THEN substring(a.gatilho from '[0-9]+$')::int ELSE greatest(coalesce(nullif(a.delay_dias,0),3),1) END;
      FOR r IN SELECT v.id, v.cliente_id, coalesce(m.nome,'') AS vend FROM public.vendas v LEFT JOIN public.tenant_members m ON m.user_id = v.vendedor_id AND m.tenant_id = v.tenant_id
               WHERE v.tenant_id = a.tenant_id AND v.status = 'finalizada' AND v.cliente_id IS NOT NULL AND v.created_at >= v_desde
                 AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN v_hoje - v_dias - 1 AND v_hoje - v_dias
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.cliente_id, 'pv' || v_dias || ':' || r.id, a.gatilho, a.mensagem, jsonb_build_object('vendedora', r.vend)) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho IN ('cliente_novo','boas_vindas') THEN
      FOR r IN SELECT c.id FROM public.clientes c WHERE c.tenant_id = a.tenant_id AND c.created_at >= v_desde
               AND (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date >= v_hoje - 1
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.id, 'novo:' || r.id, a.gatilho, a.mensagem) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'aniversario' THEN
      v_dias := CASE WHEN coalesce(a.delay_dias,0) > 0 THEN a.delay_dias ELSE 3 END;
      FOR r IN SELECT c.id FROM public.clientes c WHERE c.tenant_id = a.tenant_id AND c.data_nascimento IS NOT NULL
               AND to_char(c.data_nascimento, 'MM-DD') = to_char(v_hoje + v_dias, 'MM-DD')
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.id, 'aniv:' || r.id || ':' || extract(year FROM v_hoje), a.gatilho, a.mensagem) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho IN ('aniversario_casamento','aniversario_namoro','aniversario_parceiro') THEN
      v_campo := CASE a.gatilho WHEN 'aniversario_casamento' THEN 'data_casamento' WHEN 'aniversario_namoro' THEN 'data_namoro' ELSE 'parceiro_nascimento' END;
      v_dias := CASE WHEN a.gatilho = 'aniversario_parceiro' THEN (CASE WHEN coalesce(a.delay_dias,0) > 0 THEN a.delay_dias ELSE 3 END) ELSE greatest(coalesce(a.delay_dias,0),0) END;
      FOR r IN SELECT c.id, c.metadata->>'parceiro_nome' AS parceiro FROM public.clientes c
               WHERE c.tenant_id = a.tenant_id AND coalesce(c.metadata->>v_campo,'') ~ '^\d{4}-\d{2}-\d{2}$'
                 AND to_char((c.metadata->>v_campo)::date, 'MM-DD') = to_char(v_hoje + v_dias, 'MM-DD')
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.id, 'dt:' || a.gatilho || ':' || r.id || ':' || extract(year FROM v_hoje), a.gatilho, a.mensagem,
             jsonb_build_object('parceiro', coalesce(nullif(r.parceiro,''), 'seu amor'))) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho IN ('reativacao','campanha_agressiva_d90') THEN
      v_dias := CASE WHEN a.gatilho = 'campanha_agressiva_d90' THEN 90 WHEN coalesce(a.delay_dias,0) > 0 THEN a.delay_dias ELSE 60 END;
      FOR r IN SELECT c.id, c.ultima_compra FROM public.clientes c WHERE c.tenant_id = a.tenant_id AND c.ultima_compra IS NOT NULL
               AND (c.ultima_compra AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN v_hoje - v_dias - 3 AND v_hoje - v_dias
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.id, 'rea' || v_dias || ':' || r.id || ':' || (r.ultima_compra::date), a.gatilho, a.mensagem) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'previsao_recompra' THEN
      FOR r IN SELECT c.id, c.proxima_compra_prevista FROM public.clientes c WHERE c.tenant_id = a.tenant_id AND c.proxima_compra_prevista IS NOT NULL
               AND c.proxima_compra_prevista::date BETWEEN v_hoje AND v_hoje + 7
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.id, 'prev:' || r.id || ':' || (r.proxima_compra_prevista::date), a.gatilho, a.mensagem) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'vip' THEN
      FOR r IN SELECT c.id FROM public.clientes c JOIN public.niveis_fidelidade nf ON nf.id = c.nivel_fidelidade_id
               WHERE c.tenant_id = a.tenant_id AND nf.nome ILIKE '%vip%' AND c.ultima_compra >= v_desde
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.id, 'vip:' || r.id, a.gatilho, a.mensagem) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'carrinho_abandonado' THEN
      v_dias := greatest(coalesce(nullif(a.delay_dias,0),1),1);
      FOR r IN SELECT v.id, v.cliente_id FROM public.vendas v
               WHERE v.tenant_id = a.tenant_id AND v.status = 'pendente' AND v.cliente_id IS NOT NULL AND v.created_at >= v_desde
                 AND v.created_at BETWEEN now() - make_interval(days => v_dias + 1) AND now() - make_interval(days => v_dias)
                 AND NOT EXISTS (SELECT 1 FROM public.vendas f WHERE f.tenant_id = v.tenant_id AND f.cliente_id = v.cliente_id AND f.status = 'finalizada' AND f.created_at > v.created_at)
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.cliente_id, 'carr:' || r.id, a.gatilho, a.mensagem) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'cupom_disponivel' THEN
      FOR r IN SELECT cp.id, cp.cliente_id, cp.codigo FROM public.cupons cp
               WHERE cp.tenant_id = a.tenant_id AND cp.cliente_id IS NOT NULL AND cp.status = 'active'
                 AND cp.trigger_type IS DISTINCT FROM 'reactivation'
                 AND cp.created_at >= greatest(v_desde, now() - interval '2 days')
                 AND coalesce(cp.usage_count,0) < coalesce(cp.usage_limit, 1000000)
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.cliente_id, 'cup:' || r.id, a.gatilho, a.mensagem, jsonb_build_object('cupom', r.codigo)) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'indicacao' THEN
      v_dias := greatest(coalesce(nullif(a.delay_dias,0),3),1);
      FOR r IN SELECT DISTINCT ON (v.cliente_id) v.id, v.cliente_id FROM public.vendas v
               WHERE v.tenant_id = a.tenant_id AND v.status = 'finalizada' AND v.cliente_id IS NOT NULL AND v.created_at >= v_desde
                 AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN v_hoje - v_dias - 1 AND v_hoje - v_dias
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.cliente_id, 'ind:' || r.cliente_id, a.gatilho, a.mensagem) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'fidelidade_pontos' THEN
      v_dias := greatest(coalesce(a.delay_dias,0),0);
      FOR r IN SELECT v.id, v.cliente_id, c.saldo_fidelidade FROM public.vendas v JOIN public.clientes c ON c.id = v.cliente_id
               WHERE v.tenant_id = a.tenant_id AND v.status = 'finalizada' AND v.created_at >= v_desde AND coalesce(c.saldo_fidelidade,0) > 0
                 AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN v_hoje - v_dias - 1 AND v_hoje - v_dias
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.cliente_id, 'pts:' || r.id, a.gatilho, a.mensagem, jsonb_build_object('pontos', r.saldo_fidelidade)) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'nps' THEN
      v_dias := greatest(coalesce(nullif(a.delay_dias,0),2),1);
      FOR r IN SELECT v.id, v.cliente_id FROM public.vendas v
               WHERE v.tenant_id = a.tenant_id AND v.status = 'finalizada' AND v.cliente_id IS NOT NULL AND v.created_at >= v_desde
                 AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN v_hoje - v_dias - 1 AND v_hoje - v_dias
                 AND NOT EXISTS (SELECT 1 FROM public.nps_respostas q WHERE q.venda_id = v.id AND q.respondido_em IS NOT NULL)
      LOOP
        v_link := public.fn_link_nps(a.tenant_id, r.id, r.cliente_id);
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.cliente_id, 'nps:' || r.id, a.gatilho, a.mensagem, jsonb_build_object('link_nps', v_link, 'link', v_link)) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'csat' THEN
      v_dias := greatest(coalesce(a.delay_dias,0),0);
      FOR r IN SELECT v.id, v.cliente_id, v.vendedor_id, v.loja_id, coalesce(m.nome,'') AS vend FROM public.vendas v LEFT JOIN public.tenant_members m ON m.user_id = v.vendedor_id AND m.tenant_id = v.tenant_id
               WHERE v.tenant_id = a.tenant_id AND v.status = 'finalizada' AND v.cliente_id IS NOT NULL AND v.created_at >= v_desde
                 AND (v_dias > 0 OR v.created_at <= now() - interval '2 hours')
                 AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN v_hoje - v_dias - 1 AND v_hoje - v_dias
      LOOP
        v_link := public.fn_link_csat(a.tenant_id, r.id, r.cliente_id, r.vendedor_id, r.loja_id);
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.cliente_id, 'csat:' || r.id, a.gatilho, a.mensagem, jsonb_build_object('link', v_link, 'vendedora', r.vend)) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'presente_amiga' THEN
      IF to_char(v_hoje, 'MM-DD') = coalesce(nullif(a.opcoes->>'data',''), '07-20') THEN
        FOR r IN SELECT c.id FROM public.clientes c WHERE c.tenant_id = a.tenant_id AND coalesce(c.ultima_compra, c.created_at) >= now() - interval '365 days'
        LOOP
          IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.id, 'amiga:' || r.id || ':' || extract(year FROM v_hoje), a.gatilho, a.mensagem) THEN n := n + 1; END IF;
        END LOOP;
      END IF;
    END IF;

    total := total + n;
  END LOOP;
  RETURN jsonb_build_object('enfileiradas', total, 'em', now());
END $$;

CREATE OR REPLACE FUNCTION public.trg_encomenda_pronta() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'confirmada' AND OLD.status IS DISTINCT FROM 'confirmada' AND NEW.cliente_id IS NOT NULL THEN
    PERFORM public.fn_disparar_gatilho(NEW.tenant_id, 'encomenda_pronta', NEW.cliente_id, 'enc:' || NEW.id);
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_encomenda_pronta ON public.encomendas;
CREATE TRIGGER trg_encomenda_pronta AFTER UPDATE OF status ON public.encomendas FOR EACH ROW EXECUTE FUNCTION public.trg_encomenda_pronta();

CREATE OR REPLACE FUNCTION public.trg_variante_reposta() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w record; v_prod text; v_loja text; v_tem_auto boolean; v_nome text; v_ok boolean;
BEGIN
  IF NOT (coalesce(OLD.estoque,0) <= 0 AND NEW.estoque > 0) THEN RETURN NEW; END IF;
  SELECT p.nome, t.store_name INTO v_prod, v_loja FROM public.produtos p JOIN public.tenants t ON t.id = p.tenant_id WHERE p.id = NEW.produto_id;
  v_nome := v_prod || coalesce(' (' || nullif(NEW.tamanho,'') || ')','');
  SELECT EXISTS (SELECT 1 FROM public.automacoes WHERE tenant_id = NEW.tenant_id AND gatilho = 'produto_disponivel') INTO v_tem_auto;
  FOR w IN SELECT * FROM public.lista_espera
           WHERE tenant_id = NEW.tenant_id AND produto_id = NEW.produto_id AND status = 'aguardando'
             AND (variante_id = NEW.id OR (variante_id IS NULL AND (coalesce(tamanho,'') = '' OR lower(tamanho) = lower(coalesce(NEW.tamanho,''))) AND (coalesce(cor,'') = '' OR lower(cor) = lower(coalesce(NEW.cor,'')))))
           ORDER BY created_at LIMIT greatest(NEW.estoque * 2, 3)
  LOOP
    IF v_tem_auto AND w.cliente_id IS NOT NULL THEN
      v_ok := public.fn_disparar_gatilho(NEW.tenant_id, 'produto_disponivel', w.cliente_id, 'prod:' || w.id, jsonb_build_object('produto', v_nome));
    ELSIF NOT v_tem_auto THEN
      v_ok := public.fn_enfileirar_simples(NEW.tenant_id, w.cliente_id, w.telefone,
        'Boa notícia, ' || split_part(coalesce(w.cliente_nome,'cliente'),' ',1) || '! ' || v_nome || ' voltou ao estoque na ' || v_loja || '. Quer que eu separe para você?', 2);
    ELSE
      v_ok := false;
    END IF;
    IF v_ok THEN UPDATE public.lista_espera SET status = 'avisada', avisada_em = now() WHERE id = w.id; END IF;
  END LOOP;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.fn_fila_claim(_limit integer DEFAULT 30)
RETURNS TABLE(id uuid, tenant_id uuid, telefone text, mensagem text, tentativas integer, ignora_horario boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE v_hora int := extract(hour FROM now() AT TIME ZONE 'America/Sao_Paulo');
BEGIN
  UPDATE public.fila_mensagens f
     SET status = CASE WHEN f.tentativas + 1 >= 5 THEN 'erro' ELSE 'pendente' END,
         tentativas = f.tentativas + 1, erro = 'Envio interrompido antes de confirmar', processando_em = NULL
   WHERE f.status = 'processando' AND coalesce(f.processando_em, f.created_at) < now() - interval '5 minutes';

  RETURN QUERY
  UPDATE public.fila_mensagens f SET status = 'processando', processando_em = now()
   WHERE f.id IN (
     SELECT q.id FROM public.fila_mensagens q JOIN public.tenants t ON t.id = q.tenant_id
      WHERE q.status = 'pendente' AND q.agendado_para <= now()
        AND coalesce((t.settings->'envio'->>'pausado')::boolean, false) = false
        AND (q.ignora_horario OR (v_hora >= coalesce((t.settings->'envio'->>'inicio')::int, 8) AND v_hora < coalesce((t.settings->'envio'->>'fim')::int, 20)))
        AND EXISTS (SELECT 1 FROM public.configuracoes_zapi z WHERE z.tenant_id = q.tenant_id AND z.is_active AND z.conectado IS DISTINCT FROM false)
      ORDER BY q.prioridade DESC, q.agendado_para
      LIMIT _limit FOR UPDATE OF q SKIP LOCKED)
  RETURNING f.id, f.tenant_id, f.telefone, f.mensagem, f.tentativas, f.ignora_horario;
END $$;

CREATE OR REPLACE FUNCTION public.fn_zapi_status(_instance text, _ids text[], _status text) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer; s text := upper(coalesce(_status,'')); novo text; rank_novo int;
BEGIN
  novo := CASE WHEN s IN ('READ','PLAYED') THEN 'lida' WHEN s IN ('RECEIVED','READ_BY_ME') THEN 'recebida' WHEN s = 'SENT' THEN 'enviada' ELSE NULL END;
  IF novo IS NULL THEN RETURN 0; END IF;
  rank_novo := CASE novo WHEN 'lida' THEN 3 WHEN 'recebida' THEN 2 ELSE 1 END;
  UPDATE public.fila_mensagens f
     SET entrega = novo,
         entregue_em = CASE WHEN rank_novo >= 2 THEN coalesce(f.entregue_em, now()) ELSE f.entregue_em END,
         lido_em = CASE WHEN rank_novo = 3 THEN coalesce(f.lido_em, now()) ELSE f.lido_em END
   WHERE f.tenant_id IN (SELECT tenant_id FROM public.configuracoes_zapi WHERE instance_id = _instance)
     AND (f.message_id = ANY(_ids) OR f.zaap_id = ANY(_ids))
     AND CASE coalesce(f.entrega,'') WHEN 'lida' THEN 3 WHEN 'recebida' THEN 2 WHEN 'enviada' THEN 1 ELSE 0 END < rank_novo;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.fn_zapi_set_conexao(_instance text, _conectado boolean, _detalhe text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.configuracoes_zapi SET conectado = _conectado, status_checado_em = now(), status_detalhe = left(_detalhe, 300) WHERE instance_id = _instance
$$;

CREATE OR REPLACE FUNCTION public.fn_optout_whatsapp(_instance text, _phone text, _texto text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t uuid; txt text; acao text; fim text := right(regexp_replace(coalesce(_phone,''), '\D', '', 'g'), 8); n integer := 0; k integer := 0;
BEGIN
  SELECT tenant_id INTO t FROM public.configuracoes_zapi WHERE instance_id = _instance LIMIT 1;
  IF t IS NULL OR length(fim) < 8 THEN RETURN jsonb_build_object('acao', NULL); END IF;
  txt := trim(regexp_replace(translate(lower(coalesce(_texto,'')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '[^a-z ]', '', 'g'));
  acao := CASE
    WHEN txt IN ('sair','parar','pare','stop','descadastrar','sair da lista','cancelar inscricao','nao quero receber','nao quero mais receber','nao quero mais mensagens','remover meu numero') THEN 'optout'
    WHEN txt IN ('voltar','quero receber','reativar') THEN 'optin'
    ELSE NULL END;
  IF acao IS NULL THEN RETURN jsonb_build_object('acao', NULL); END IF;
  UPDATE public.clientes SET aceita_marketing = (acao = 'optin')
   WHERE tenant_id = t AND right(regexp_replace(coalesce(whatsapp,''), '\D', '', 'g'), 8) = fim;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF acao = 'optout' THEN
    UPDATE public.fila_mensagens SET status = 'cancelado', erro = 'Cliente pediu para sair da lista'
     WHERE tenant_id = t AND status = 'pendente' AND right(regexp_replace(coalesce(telefone,''), '\D', '', 'g'), 8) = fim;
    GET DIAGNOSTICS k = ROW_COUNT;
  END IF;
  RETURN jsonb_build_object('acao', acao, 'clientes', n, 'canceladas', k, 'tenant_id', t);
END $$;

REVOKE EXECUTE ON FUNCTION public.fn_fila_claim(integer), public.fn_zapi_status(text, text[], text), public.fn_zapi_set_conexao(text, boolean, text),
  public.fn_optout_whatsapp(text, text, text), public.fn_disparar_gatilho(uuid, text, uuid, text, jsonb), public.fn_link_nps(uuid, uuid, uuid),
  public.fn_link_csat(uuid, uuid, uuid, uuid, uuid), public.fn_proximo_horario_envio(timestamptz, uuid), public.trg_encomenda_pronta(), public.trg_variante_reposta()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_fila_claim(integer), public.fn_zapi_status(text, text[], text), public.fn_zapi_set_conexao(text, boolean, text),
  public.fn_optout_whatsapp(text, text, text) TO service_role;

-- Verificação de conexão a cada 10 min (mesmo padrão do process-message-queue)
DO $$
BEGIN
  PERFORM cron.unschedule('zapi-status-check') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'zapi-status-check');
  PERFORM cron.schedule('zapi-status-check', '*/10 * * * *', $c$
    SELECT net.http_post(
      url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'edge_function_url') || '/system-automations',
      headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')),
      body := '{"task":"check-zapi-status"}'::jsonb);
  $c$);
END $$;
