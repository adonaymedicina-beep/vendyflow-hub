-- Motor de automações, reservas de peças, lista de espera, kits e bônus.
-- Tudo roda dentro do banco (pg_cron), sem depender de Vault nem de HTTP.

-- ===== Colunas novas =====
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS aceita_marketing boolean NOT NULL DEFAULT true;
ALTER TABLE public.cupons ADD COLUMN IF NOT EXISTS cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL;
ALTER TABLE public.crediario_parcelas
  ADD COLUMN IF NOT EXISTS lembrete_hoje_enviado boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS lembrete_atraso_enviado boolean NOT NULL DEFAULT false;
ALTER TABLE public.vendas ADD COLUMN IF NOT EXISTS origem text NOT NULL DEFAULT 'balcao';

-- ===== Tabelas =====
CREATE TABLE IF NOT EXISTS public.automacao_envios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  automacao_id uuid REFERENCES public.automacoes(id) ON DELETE SET NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE CASCADE,
  gatilho text NOT NULL,
  chave text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, chave)
);
CREATE INDEX IF NOT EXISTS idx_automacao_envios_tenant_data ON public.automacao_envios (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_automacao_envios_cliente ON public.automacao_envios (cliente_id);

CREATE TABLE IF NOT EXISTS public.reservas_pecas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  loja_id uuid REFERENCES public.lojas(id) ON DELETE SET NULL,
  variante_id uuid NOT NULL REFERENCES public.produto_variantes(id) ON DELETE CASCADE,
  produto_id uuid REFERENCES public.produtos(id) ON DELETE SET NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  cliente_nome text,
  cliente_telefone text,
  quantidade integer NOT NULL DEFAULT 1 CHECK (quantidade > 0),
  sinal_centavos integer NOT NULL DEFAULT 0 CHECK (sinal_centavos >= 0),
  expira_em timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa','convertida','expirada','cancelada')),
  origem text NOT NULL DEFAULT 'balcao',
  observacao text,
  criado_por uuid,
  aviso_enviado boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reservas_tenant_status ON public.reservas_pecas (tenant_id, status, expira_em);
CREATE INDEX IF NOT EXISTS idx_reservas_variante ON public.reservas_pecas (variante_id) WHERE status = 'ativa';
CREATE INDEX IF NOT EXISTS idx_reservas_cliente ON public.reservas_pecas (cliente_id);

CREATE TABLE IF NOT EXISTS public.lista_espera (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  cliente_nome text,
  telefone text,
  produto_id uuid NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  variante_id uuid REFERENCES public.produto_variantes(id) ON DELETE SET NULL,
  tamanho text,
  cor text,
  status text NOT NULL DEFAULT 'aguardando' CHECK (status IN ('aguardando','avisada','atendida','cancelada')),
  origem text NOT NULL DEFAULT 'balcao',
  avisada_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_lista_espera_tenant ON public.lista_espera (tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_lista_espera_produto ON public.lista_espera (produto_id) WHERE status = 'aguardando';
CREATE INDEX IF NOT EXISTS idx_lista_espera_cliente ON public.lista_espera (cliente_id);

CREATE TABLE IF NOT EXISTS public.kits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  nome text NOT NULL,
  descricao text,
  desconto_percentual numeric(5,2) NOT NULL DEFAULT 10 CHECK (desconto_percentual >= 0 AND desconto_percentual <= 90),
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_kits_tenant ON public.kits (tenant_id);
CREATE TABLE IF NOT EXISTS public.kit_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  kit_id uuid NOT NULL REFERENCES public.kits(id) ON DELETE CASCADE,
  produto_id uuid NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  quantidade integer NOT NULL DEFAULT 1 CHECK (quantidade > 0)
);
CREATE INDEX IF NOT EXISTS idx_kit_itens_kit ON public.kit_itens (kit_id);
CREATE INDEX IF NOT EXISTS idx_kit_itens_produto ON public.kit_itens (produto_id);
CREATE INDEX IF NOT EXISTS idx_kit_itens_tenant ON public.kit_itens (tenant_id);

CREATE TABLE IF NOT EXISTS public.bonus_regras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  nome text NOT NULL,
  periodo text NOT NULL CHECK (periodo IN ('dia','semana','mes')),
  metrica text NOT NULL CHECK (metrica IN ('faturamento','itens','ticket_medio','pct_meta')),
  limite numeric NOT NULL CHECK (limite >= 0),
  bonus_centavos integer NOT NULL CHECK (bonus_centavos >= 0),
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bonus_regras_tenant ON public.bonus_regras (tenant_id);
CREATE TABLE IF NOT EXISTS public.bonus_apurados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  regra_id uuid NOT NULL REFERENCES public.bonus_regras(id) ON DELETE CASCADE,
  vendedor_id uuid NOT NULL,
  periodo_inicio date NOT NULL,
  periodo_fim date NOT NULL,
  valor_metrica numeric NOT NULL DEFAULT 0,
  bonus_centavos integer NOT NULL,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','pago','cancelado')),
  pago_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (regra_id, vendedor_id, periodo_inicio)
);
CREATE INDEX IF NOT EXISTS idx_bonus_apurados_tenant ON public.bonus_apurados (tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_bonus_apurados_regra ON public.bonus_apurados (regra_id);

-- ===== RLS =====
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['reservas_pecas','lista_espera','kits','kit_itens','bonus_regras','bonus_apurados'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_tenant', t);
    EXECUTE format($p$CREATE POLICY %I ON public.%I FOR ALL TO authenticated
      USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = (SELECT auth.uid())))
      WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = (SELECT auth.uid())))$p$,
      t || '_tenant', t);
  END LOOP;
END $$;
ALTER TABLE public.automacao_envios ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS automacao_envios_select ON public.automacao_envios;
CREATE POLICY automacao_envios_select ON public.automacao_envios FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_members WHERE user_id = (SELECT auth.uid())));

-- ===== Auxiliares =====
CREATE OR REPLACE FUNCTION public.fn_fmt_telefone(_t text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN regexp_replace(coalesce(_t,''), '\D', '', 'g') = '' THEN NULL
    WHEN length(regexp_replace(_t, '\D', '', 'g')) IN (10,11) THEN '55' || regexp_replace(_t, '\D', '', 'g')
    ELSE regexp_replace(_t, '\D', '', 'g')
  END
$$;

CREATE OR REPLACE FUNCTION public.fn_brl(_c bigint) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT 'R$ ' || replace(replace(replace(to_char(coalesce(_c,0)/100.0, 'FM999,999,990.00'), ',', '#'), '.', ','), '#', '.')
$$;

-- Ajusta o horário para a janela 9h–20h (Brasília).
CREATE OR REPLACE FUNCTION public.fn_proximo_horario_envio(_ts timestamptz DEFAULT now()) RETURNS timestamptz
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE l timestamp := _ts AT TIME ZONE 'America/Sao_Paulo';
BEGIN
  IF extract(hour FROM l) < 9 THEN
    l := date_trunc('day', l) + interval '9 hours';
  ELSIF extract(hour FROM l) >= 20 THEN
    l := date_trunc('day', l) + interval '1 day 9 hours';
  END IF;
  RETURN l AT TIME ZONE 'America/Sao_Paulo';
END $$;

CREATE OR REPLACE FUNCTION public.fn_tenant_tem_whatsapp(_tenant uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.configuracoes_zapi z
                 WHERE z.tenant_id = _tenant AND z.is_active AND coalesce(z.instance_id,'') <> '' AND coalesce(z.token,'') <> '')
$$;

-- Enfileira uma mensagem simples (sem checar opt-out). Retorna false se a loja não tem WhatsApp.
CREATE OR REPLACE FUNCTION public.fn_enfileirar_simples(_tenant uuid, _cliente uuid, _tel text, _msg text, _prio integer DEFAULT 1, _quando timestamptz DEFAULT now())
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tel text := public.fn_fmt_telefone(_tel);
BEGIN
  IF v_tel IS NULL OR coalesce(_msg,'') = '' OR NOT public.fn_tenant_tem_whatsapp(_tenant) THEN RETURN false; END IF;
  INSERT INTO public.fila_mensagens (tenant_id, cliente_id, telefone, mensagem, prioridade, status, agendado_para)
  VALUES (_tenant, _cliente, v_tel, _msg, _prio, 'pendente', public.fn_proximo_horario_envio(_quando));
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.fn_render_msg(_tpl text, _nome text, _loja text, _extra jsonb DEFAULT '{}'::jsonb) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE r text := coalesce(_tpl,''); k text; v text;
        pn text := split_part(coalesce(nullif(trim(_nome),''),'cliente'), ' ', 1);
BEGIN
  r := replace(replace(r, '{{nome}}', pn), '{nome}', pn);
  r := replace(replace(r, '{{loja}}', coalesce(_loja,'')), '{loja}', coalesce(_loja,''));
  r := replace(replace(r, '{vendedora}', coalesce(_extra->>'vendedora', 'nossa equipe')), '{{vendedora}}', coalesce(_extra->>'vendedora', 'nossa equipe'));
  FOR k, v IN SELECT * FROM jsonb_each_text(coalesce(_extra,'{}'::jsonb)) LOOP
    r := replace(replace(r, '{' || k || '}', v), '{{' || k || '}}', v);
  END LOOP;
  RETURN r;
END $$;

-- Gera cupom pessoal (10%, 7 dias, 1 uso) e devolve o código.
CREATE OR REPLACE FUNCTION public.fn_criar_cupom_pessoal(_tenant uuid, _cliente uuid, _pct numeric DEFAULT 10, _dias integer DEFAULT 7)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cod text := 'VOLTA' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));
BEGIN
  INSERT INTO public.cupons (tenant_id, loja_id, nome, codigo, trigger_type, discount_type, discount_value, validity_days, validity_date, usage_limit, usage_count, status, cliente_id, channel)
  VALUES (_tenant, (SELECT id FROM public.lojas WHERE tenant_id = _tenant ORDER BY is_principal DESC, created_at LIMIT 1), 'Cupom pessoal automático', v_cod, 'reactivation', 'percentage', _pct, _dias, (current_date + _dias), 1, 0, 'active', _cliente, 'whatsapp');
  RETURN v_cod;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END $$;

-- Enfileira a mensagem de uma automação para um cliente, uma única vez por chave.
CREATE OR REPLACE FUNCTION public.fn_enfileirar_auto(_tenant uuid, _auto uuid, _cliente uuid, _chave text, _gatilho text, _tpl text, _extra jsonb DEFAULT '{}'::jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record; v_loja text; v_msg text; v_extra jsonb := coalesce(_extra,'{}'::jsonb); v_cupom text; v_hoje integer; v_id uuid;
BEGIN
  SELECT nome, whatsapp, aceita_marketing INTO c FROM public.clientes WHERE id = _cliente AND tenant_id = _tenant;
  IF NOT FOUND OR NOT c.aceita_marketing OR public.fn_fmt_telefone(c.whatsapp) IS NULL THEN RETURN false; END IF;

  SELECT count(*) INTO v_hoje FROM public.automacao_envios WHERE tenant_id = _tenant AND created_at >= date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
  IF v_hoje >= 150 THEN RETURN false; END IF; -- limite diário por loja

  INSERT INTO public.automacao_envios (tenant_id, automacao_id, cliente_id, gatilho, chave)
  VALUES (_tenant, _auto, _cliente, _gatilho, _chave) ON CONFLICT (tenant_id, chave) DO NOTHING RETURNING id INTO v_id;
  IF v_id IS NULL THEN RETURN false; END IF;

  SELECT store_name INTO v_loja FROM public.tenants WHERE id = _tenant;
  IF _tpl LIKE '%{cupom}%' OR _tpl LIKE '%{{cupom}}%' THEN
    v_cupom := public.fn_criar_cupom_pessoal(_tenant, _cliente);
    v_extra := v_extra || jsonb_build_object('cupom', coalesce(v_cupom, ''));
  END IF;
  v_msg := public.fn_render_msg(_tpl, c.nome, v_loja, v_extra);
  INSERT INTO public.fila_mensagens (tenant_id, cliente_id, telefone, mensagem, prioridade, status, agendado_para)
  VALUES (_tenant, _cliente, public.fn_fmt_telefone(c.whatsapp), v_msg, 0, 'pendente', public.fn_proximo_horario_envio(now()));
  RETURN true;
END $$;

-- ===== Motor de automações =====
CREATE OR REPLACE FUNCTION public.fn_executar_automacoes() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a record; r record; n int; total int := 0; v_dias int; v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  FOR a IN
    SELECT au.id, au.tenant_id, au.gatilho, au.mensagem, au.delay_dias
    FROM public.automacoes au JOIN public.tenants t ON t.id = au.tenant_id
    WHERE au.ativa AND coalesce(au.mensagem,'') <> '' AND t.deleted_at IS NULL
      AND public.fn_tenant_tem_whatsapp(au.tenant_id)
  LOOP
    n := 0;
    IF a.gatilho IN ('agradecimento_compra') THEN
      v_dias := greatest(coalesce(a.delay_dias,0),0);
      FOR r IN SELECT v.id, v.cliente_id, coalesce(m.nome,'') AS vend FROM public.vendas v LEFT JOIN public.tenant_members m ON m.user_id = v.vendedor_id AND m.tenant_id = v.tenant_id
               WHERE v.tenant_id = a.tenant_id AND v.status = 'finalizada' AND v.cliente_id IS NOT NULL
                 AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN v_hoje - v_dias - 1 AND v_hoje - v_dias
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.cliente_id, 'agr:' || r.id, a.gatilho, a.mensagem, jsonb_build_object('vendedora', r.vend)) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'pos_venda' OR a.gatilho ~ '^pos_venda_[0-9]+$' THEN
      v_dias := CASE WHEN a.gatilho ~ '^pos_venda_[0-9]+$' THEN substring(a.gatilho from '[0-9]+$')::int ELSE greatest(coalesce(nullif(a.delay_dias,0),3),1) END;
      FOR r IN SELECT v.id, v.cliente_id, coalesce(m.nome,'') AS vend FROM public.vendas v LEFT JOIN public.tenant_members m ON m.user_id = v.vendedor_id AND m.tenant_id = v.tenant_id
               WHERE v.tenant_id = a.tenant_id AND v.status = 'finalizada' AND v.cliente_id IS NOT NULL
                 AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN v_hoje - v_dias - 1 AND v_hoje - v_dias
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.cliente_id, 'pv' || v_dias || ':' || r.id, a.gatilho, a.mensagem, jsonb_build_object('vendedora', r.vend)) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho IN ('cliente_novo','boas_vindas') THEN
      FOR r IN SELECT c.id FROM public.clientes c WHERE c.tenant_id = a.tenant_id
               AND (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date >= v_hoje - 1
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.id, 'novo:' || r.id, a.gatilho, a.mensagem) THEN n := n + 1; END IF;
      END LOOP;

    ELSIF a.gatilho = 'aniversario' THEN
      v_dias := CASE WHEN coalesce(a.delay_dias,0) > 0 THEN a.delay_dias ELSE 3 END; -- avisa X dias antes
      FOR r IN SELECT c.id FROM public.clientes c WHERE c.tenant_id = a.tenant_id AND c.data_nascimento IS NOT NULL
               AND to_char(c.data_nascimento, 'MM-DD') = to_char(v_hoje + v_dias, 'MM-DD')
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.id, 'aniv:' || r.id || ':' || extract(year FROM v_hoje), a.gatilho, a.mensagem) THEN n := n + 1; END IF;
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
               WHERE c.tenant_id = a.tenant_id AND nf.nome ILIKE '%vip%'
      LOOP
        IF public.fn_enfileirar_auto(a.tenant_id, a.id, r.id, 'vip:' || r.id, a.gatilho, a.mensagem) THEN n := n + 1; END IF;
      END LOOP;
    END IF;

    IF n > 0 THEN total := total + n; END IF;
  END LOOP;
  RETURN jsonb_build_object('enfileiradas', total, 'em', now());
END $$;

-- ===== Lembretes de crediário: D-3, D0 e D+3 =====
CREATE OR REPLACE FUNCTION public.fn_lembretes_crediario() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record; v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date; n int := 0; v_msg text; v_pix text;
BEGIN
  FOR p IN
    SELECT cp.id, cp.tenant_id, cp.cliente_id, cp.numero_parcela, cp.valor, cp.data_vencimento, cp.link_pix, cp.link_boleto,
           cp.lembrete_3d_enviado, cp.lembrete_hoje_enviado, cp.lembrete_atraso_enviado, c.nome, c.whatsapp, t.store_name
    FROM public.crediario_parcelas cp
    JOIN public.clientes c ON c.id = cp.cliente_id JOIN public.tenants t ON t.id = cp.tenant_id
    WHERE cp.status IN ('pendente','enviado','vencido') AND t.deleted_at IS NULL
      AND cp.data_vencimento BETWEEN v_hoje - 3 AND v_hoje + 3
  LOOP
    v_pix := CASE WHEN coalesce(p.link_pix,'') <> '' THEN E'\nPague por PIX: ' || p.link_pix WHEN coalesce(p.link_boleto,'') <> '' THEN E'\nBoleto: ' || p.link_boleto ELSE '' END;
    v_msg := NULL;
    IF p.data_vencimento = v_hoje + 3 AND NOT p.lembrete_3d_enviado THEN
      v_msg := 'Olá, ' || split_part(p.nome,' ',1) || '! Lembrete da ' || p.store_name || ': a parcela ' || p.numero_parcela || ' de ' || public.fn_brl(round(p.valor)::bigint) || ' vence em ' || to_char(p.data_vencimento,'DD/MM') || '.' || v_pix;
      IF public.fn_enfileirar_simples(p.tenant_id, p.cliente_id, p.whatsapp, v_msg, 1) THEN UPDATE public.crediario_parcelas SET lembrete_3d_enviado = true WHERE id = p.id; n := n + 1; END IF;
    ELSIF p.data_vencimento = v_hoje AND NOT p.lembrete_hoje_enviado THEN
      v_msg := 'Olá, ' || split_part(p.nome,' ',1) || '! Hoje vence a parcela ' || p.numero_parcela || ' de ' || public.fn_brl(round(p.valor)::bigint) || ' na ' || p.store_name || '.' || v_pix;
      IF public.fn_enfileirar_simples(p.tenant_id, p.cliente_id, p.whatsapp, v_msg, 1) THEN UPDATE public.crediario_parcelas SET lembrete_hoje_enviado = true WHERE id = p.id; n := n + 1; END IF;
    ELSIF p.data_vencimento = v_hoje - 3 AND NOT p.lembrete_atraso_enviado THEN
      v_msg := 'Olá, ' || split_part(p.nome,' ',1) || '. A parcela ' || p.numero_parcela || ' de ' || public.fn_brl(round(p.valor)::bigint) || ' venceu em ' || to_char(p.data_vencimento,'DD/MM') || '. Se já pagou, desconsidere; se não, fale com a gente para regularizar.' || v_pix;
      IF public.fn_enfileirar_simples(p.tenant_id, p.cliente_id, p.whatsapp, v_msg, 1) THEN UPDATE public.crediario_parcelas SET lembrete_atraso_enviado = true WHERE id = p.id; n := n + 1; END IF;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('lembretes', n);
END $$;

-- ===== Reservas =====
CREATE OR REPLACE VIEW public.variantes_disponiveis WITH (security_invoker = true) AS
SELECT v.*, (v.estoque - coalesce(r.qtd, 0))::integer AS disponivel, coalesce(r.qtd, 0)::integer AS reservado
FROM public.produto_variantes v
LEFT JOIN (SELECT variante_id, sum(quantidade) AS qtd FROM public.reservas_pecas WHERE status = 'ativa' AND expira_em > now() GROUP BY variante_id) r
  ON r.variante_id = v.id;

CREATE OR REPLACE FUNCTION public.fn_reservar_peca_core(_tenant uuid, _loja uuid, _variante uuid, _cliente uuid, _nome text, _tel text, _qtd integer, _sinal integer, _horas integer, _origem text, _obs text, _user uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v record; v_res integer; v_id uuid; v_exp timestamptz := now() + make_interval(hours => greatest(coalesce(_horas,48),1));
BEGIN
  SELECT pv.id, pv.estoque, pv.produto_id, pv.nome, pv.cor, pv.tamanho, p.nome AS produto INTO v
  FROM public.produto_variantes pv JOIN public.produtos p ON p.id = pv.produto_id
  WHERE pv.id = _variante AND pv.tenant_id = _tenant FOR UPDATE OF pv;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'erro', 'Peça não encontrada'); END IF;
  SELECT coalesce(sum(quantidade),0) INTO v_res FROM public.reservas_pecas WHERE variante_id = _variante AND status = 'ativa' AND expira_em > now();
  IF v.estoque - v_res < greatest(coalesce(_qtd,1),1) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'Sem estoque disponível', 'disponivel', greatest(v.estoque - v_res, 0));
  END IF;
  INSERT INTO public.reservas_pecas (tenant_id, loja_id, variante_id, produto_id, cliente_id, cliente_nome, cliente_telefone, quantidade, sinal_centavos, expira_em, origem, observacao, criado_por)
  VALUES (_tenant, _loja, _variante, v.produto_id, _cliente, _nome, _tel, greatest(coalesce(_qtd,1),1), greatest(coalesce(_sinal,0),0), v_exp, coalesce(_origem,'balcao'), _obs, _user)
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('ok', true, 'reserva_id', v_id, 'expira_em', v_exp, 'produto', v.produto, 'cor', v.cor, 'tamanho', v.tamanho);
END $$;

CREATE OR REPLACE FUNCTION public.reservar_peca(_tenant uuid, _loja uuid, _variante uuid, _cliente uuid, _nome text, _tel text, _qtd integer DEFAULT 1, _sinal integer DEFAULT 0, _horas integer DEFAULT 48, _obs text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  RETURN public.fn_reservar_peca_core(_tenant, _loja, _variante, _cliente, _nome, _tel, _qtd, _sinal, _horas, 'balcao', _obs, auth.uid());
END $$;

CREATE OR REPLACE FUNCTION public.cancelar_reserva(_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_t uuid;
BEGIN
  SELECT tenant_id INTO v_t FROM public.reservas_pecas WHERE id = _id;
  IF v_t IS NULL THEN RETURN false; END IF;
  PERFORM public.assert_tenant_member(v_t);
  UPDATE public.reservas_pecas SET status = 'cancelada', updated_at = now() WHERE id = _id AND status = 'ativa';
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.fn_expirar_reservas() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n_aviso int := 0; n_exp int;
BEGIN
  FOR r IN SELECT rp.id, rp.tenant_id, rp.cliente_id, rp.cliente_telefone, rp.cliente_nome, p.nome AS produto, rp.expira_em, t.store_name
           FROM public.reservas_pecas rp JOIN public.produtos p ON p.id = rp.produto_id JOIN public.tenants t ON t.id = rp.tenant_id
           WHERE rp.status = 'ativa' AND NOT rp.aviso_enviado AND rp.expira_em BETWEEN now() AND now() + interval '6 hours' AND coalesce(rp.cliente_telefone,'') <> ''
  LOOP
    IF public.fn_enfileirar_simples(r.tenant_id, r.cliente_id, r.cliente_telefone,
         'Olá, ' || split_part(coalesce(r.cliente_nome,'cliente'),' ',1) || '! Sua peça reservada (' || r.produto || ') na ' || r.store_name || ' fica guardada até ' || to_char(r.expira_em AT TIME ZONE 'America/Sao_Paulo','DD/MM "às" HH24:MI') || '. Quer que a gente confirme?', 1)
    THEN UPDATE public.reservas_pecas SET aviso_enviado = true WHERE id = r.id; n_aviso := n_aviso + 1; END IF;
  END LOOP;
  UPDATE public.reservas_pecas SET status = 'expirada', updated_at = now() WHERE status = 'ativa' AND expira_em < now();
  GET DIAGNOSTICS n_exp = ROW_COUNT;
  RETURN jsonb_build_object('avisos', n_aviso, 'expiradas', n_exp);
END $$;

-- Venda concluída: converte reserva do mesmo cliente e fecha a lista de espera.
CREATE OR REPLACE FUNCTION public.trg_itens_venda_reserva_espera() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cli uuid; v_id uuid;
BEGIN
  SELECT cliente_id INTO v_cli FROM public.vendas WHERE id = NEW.venda_id;
  IF v_cli IS NOT NULL THEN
    SELECT id INTO v_id FROM public.reservas_pecas WHERE tenant_id = NEW.tenant_id AND variante_id = NEW.variante_id AND cliente_id = v_cli AND status = 'ativa' ORDER BY created_at LIMIT 1;
    IF v_id IS NOT NULL THEN UPDATE public.reservas_pecas SET status = 'convertida', updated_at = now() WHERE id = v_id; END IF;
    UPDATE public.lista_espera SET status = 'atendida' WHERE tenant_id = NEW.tenant_id AND cliente_id = v_cli AND produto_id = NEW.produto_id AND status IN ('aguardando','avisada');
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_itens_venda_reserva_espera ON public.itens_venda;
CREATE TRIGGER trg_itens_venda_reserva_espera AFTER INSERT ON public.itens_venda FOR EACH ROW EXECUTE FUNCTION public.trg_itens_venda_reserva_espera();

-- ===== Lista de espera: avisa quando a peça volta =====
CREATE OR REPLACE FUNCTION public.trg_variante_reposta() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w record; v_prod text; v_loja text; n int := 0;
BEGIN
  IF NOT (coalesce(OLD.estoque,0) <= 0 AND NEW.estoque > 0) THEN RETURN NEW; END IF;
  SELECT p.nome, t.store_name INTO v_prod, v_loja FROM public.produtos p JOIN public.tenants t ON t.id = p.tenant_id WHERE p.id = NEW.produto_id;
  FOR w IN SELECT * FROM public.lista_espera
           WHERE tenant_id = NEW.tenant_id AND produto_id = NEW.produto_id AND status = 'aguardando'
             AND (variante_id = NEW.id OR (variante_id IS NULL AND (coalesce(tamanho,'') = '' OR lower(tamanho) = lower(coalesce(NEW.tamanho,''))) AND (coalesce(cor,'') = '' OR lower(cor) = lower(coalesce(NEW.cor,'')))))
           ORDER BY created_at LIMIT greatest(NEW.estoque * 2, 3)
  LOOP
    IF public.fn_enfileirar_simples(NEW.tenant_id, w.cliente_id, w.telefone,
        'Boa notícia, ' || split_part(coalesce(w.cliente_nome,'cliente'),' ',1) || '! ' || v_prod || coalesce(' (' || nullif(NEW.tamanho,'') || ')','') || ' voltou ao estoque na ' || v_loja || '. Quer que eu separe para você?', 2)
    THEN UPDATE public.lista_espera SET status = 'avisada', avisada_em = now() WHERE id = w.id; n := n + 1; END IF;
  END LOOP;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_variante_reposta ON public.produto_variantes;
CREATE TRIGGER trg_variante_reposta AFTER UPDATE OF estoque ON public.produto_variantes FOR EACH ROW EXECUTE FUNCTION public.trg_variante_reposta();

-- ===== Monte o look =====
CREATE OR REPLACE FUNCTION public.fn_sugerir_look_core(_tenant uuid, _produto uuid, _limite integer DEFAULT 3)
RETURNS TABLE (produto_id uuid, nome text, preco_venda integer, categoria text, disponivel integer, motivo text, foto text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH base AS (SELECT categoria_id FROM public.produtos WHERE id = _produto AND tenant_id = _tenant),
  alvo AS (SELECT DISTINCT venda_id FROM public.itens_venda WHERE tenant_id = _tenant AND produto_id = _produto),
  junto AS (
    SELECT i.produto_id, count(DISTINCT i.venda_id) AS freq FROM public.itens_venda i JOIN alvo a ON a.venda_id = i.venda_id
    WHERE i.tenant_id = _tenant AND i.produto_id <> _produto GROUP BY 1),
  giro AS (SELECT produto_id, sum(quantidade) AS q FROM public.itens_venda WHERE tenant_id = _tenant AND created_at > now() - interval '90 days' GROUP BY 1),
  estq AS (SELECT produto_id, sum(disponivel)::int AS disp FROM public.variantes_disponiveis WHERE tenant_id = _tenant AND ativo GROUP BY 1)
  SELECT p.id, p.nome, p.preco_venda, cat.nome, e.disp,
         CASE WHEN coalesce(j.freq,0) > 0 THEN 'Clientes costumam levar junto' ELSE 'Combina e está saindo bem' END,
         (SELECT f.url_imagem FROM public.fotos_produto f WHERE f.produto_id = p.id ORDER BY f.ordem LIMIT 1)
  FROM public.produtos p
  JOIN estq e ON e.produto_id = p.id AND e.disp > 0
  LEFT JOIN public.categorias cat ON cat.id = p.categoria_id
  LEFT JOIN junto j ON j.produto_id = p.id LEFT JOIN giro g ON g.produto_id = p.id
  WHERE p.tenant_id = _tenant AND p.ativo AND p.id <> _produto
  ORDER BY (coalesce(j.freq,0) * 100 + coalesce(g.q,0) + CASE WHEN p.categoria_id IS DISTINCT FROM (SELECT categoria_id FROM base) THEN 5 ELSE 0 END) DESC, p.nome
  LIMIT greatest(_limite,1)
$$;

CREATE OR REPLACE FUNCTION public.sugerir_look(_tenant uuid, _produto uuid, _limite integer DEFAULT 3)
RETURNS TABLE (produto_id uuid, nome text, preco_venda integer, categoria text, disponivel integer, motivo text, foto text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  RETURN QUERY SELECT * FROM public.fn_sugerir_look_core(_tenant, _produto, _limite);
END $$;

-- ===== Bônus e ranking =====
-- Versão interna do ranking (sem checagem de usuário) usada pelos jobs.
CREATE OR REPLACE FUNCTION public.ranking_vendedoras_core(_tenant uuid, _de date, _ate date)
RETURNS TABLE (vendedor_id uuid, nome text, vendas integer, itens integer, faturamento bigint, ticket_medio bigint, itens_por_venda numeric, meta_centavos bigint, pct_meta numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH vv AS (
    SELECT v.id, v.vendedor_id, v.total FROM public.vendas v
    WHERE v.tenant_id = _tenant AND v.status = 'finalizada' AND v.vendedor_id IS NOT NULL
      AND (v.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _de AND _ate),
  it AS (SELECT i.venda_id, sum(i.quantidade) AS q FROM public.itens_venda i WHERE i.tenant_id = _tenant AND i.venda_id IN (SELECT id FROM vv) GROUP BY 1),
  agg AS (SELECT vv.vendedor_id AS vid, count(*)::int AS nv, coalesce(sum(it.q),0)::int AS ni, coalesce(sum(vv.total),0)::bigint AS fat
          FROM vv LEFT JOIN it ON it.venda_id = vv.id GROUP BY vv.vendedor_id),
  meta AS (SELECT m.vendedora_id AS vid, sum(m.valor_meta)::bigint AS vm FROM public.metas m
           WHERE m.tenant_id = _tenant AND m.ativo AND m.vendedora_id IS NOT NULL AND m.data_inicio <= _ate AND m.data_fim >= _de AND m.tipo_periodo = 'mes' GROUP BY 1)
  SELECT a.vid, coalesce(tm.nome, 'Vendedora'), a.nv, a.ni, a.fat,
         CASE WHEN a.nv > 0 THEN (a.fat / a.nv)::bigint ELSE 0 END,
         CASE WHEN a.nv > 0 THEN round(a.ni::numeric / a.nv, 2) ELSE 0 END,
         coalesce(me.vm, 0),
         CASE WHEN coalesce(me.vm,0) > 0 THEN round(a.fat::numeric * 100 / me.vm, 1) ELSE NULL END
  FROM agg a LEFT JOIN public.tenant_members tm ON tm.user_id = a.vid AND tm.tenant_id = _tenant LEFT JOIN meta me ON me.vid = a.vid
  ORDER BY a.fat DESC
$$;

CREATE OR REPLACE FUNCTION public.ranking_vendedoras(_tenant uuid, _de date, _ate date)
RETURNS TABLE (vendedor_id uuid, nome text, vendas integer, itens integer, faturamento bigint, ticket_medio bigint, itens_por_venda numeric, meta_centavos bigint, pct_meta numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  RETURN QUERY SELECT * FROM public.ranking_vendedoras_core(_tenant, _de, _ate);
END $$;

CREATE OR REPLACE FUNCTION public.fn_apurar_bonus(_tenant uuid, _periodo text, _de date, _ate date) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE rg record; rk record; n int := 0; v_val numeric;
BEGIN
  FOR rg IN SELECT * FROM public.bonus_regras WHERE tenant_id = _tenant AND ativo AND periodo = _periodo LOOP
    FOR rk IN SELECT * FROM public.ranking_vendedoras_core(_tenant, _de, _ate) LOOP
      v_val := CASE rg.metrica WHEN 'faturamento' THEN rk.faturamento WHEN 'itens' THEN rk.itens WHEN 'ticket_medio' THEN rk.ticket_medio WHEN 'pct_meta' THEN coalesce(rk.pct_meta,0) END;
      IF v_val >= rg.limite AND v_val > 0 THEN
        INSERT INTO public.bonus_apurados (tenant_id, regra_id, vendedor_id, periodo_inicio, periodo_fim, valor_metrica, bonus_centavos)
        VALUES (_tenant, rg.id, rk.vendedor_id, _de, _ate, v_val, rg.bonus_centavos) ON CONFLICT (regra_id, vendedor_id, periodo_inicio) DO NOTHING;
        IF FOUND THEN n := n + 1; END IF;
      END IF;
    END LOOP;
  END LOOP;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.fn_apurar_bonus_diario() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t record; v_ontem date := (now() AT TIME ZONE 'America/Sao_Paulo')::date - 1; n int := 0; v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  FOR t IN SELECT DISTINCT tenant_id FROM public.bonus_regras WHERE ativo LOOP
    n := n + public.fn_apurar_bonus(t.tenant_id, 'dia', v_ontem, v_ontem);
    IF extract(isodow FROM v_hoje) = 1 THEN n := n + public.fn_apurar_bonus(t.tenant_id, 'semana', v_hoje - 7, v_hoje - 1); END IF;
    IF extract(day FROM v_hoje) = 1 THEN n := n + public.fn_apurar_bonus(t.tenant_id, 'mes', (date_trunc('month', v_hoje) - interval '1 month')::date, v_hoje - 1); END IF;
  END LOOP;
  RETURN jsonb_build_object('apurados', n);
END $$;

CREATE OR REPLACE FUNCTION public.pagar_bonus(_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b record; v_nome text;
BEGIN
  SELECT * INTO b FROM public.bonus_apurados WHERE id = _id;
  IF NOT FOUND THEN RETURN false; END IF;
  PERFORM public.assert_tenant_member(b.tenant_id);
  IF b.status <> 'pendente' THEN RETURN false; END IF;
  SELECT coalesce(nome,'Vendedora') INTO v_nome FROM public.tenant_members WHERE user_id = b.vendedor_id AND tenant_id = b.tenant_id;
  INSERT INTO public.lancamentos_financeiros (tenant_id, tipo, valor, descricao, categoria, status, data_vencimento, data_pagamento)
  VALUES (b.tenant_id, 'despesa', b.bonus_centavos, 'Bônus ' || coalesce(v_nome,'') || ' (' || to_char(b.periodo_inicio,'DD/MM') || ' a ' || to_char(b.periodo_fim,'DD/MM') || ')', 'salario', 'pago', current_date, now());
  UPDATE public.bonus_apurados SET status = 'pago', pago_em = now() WHERE id = _id;
  RETURN true;
END $$;

-- ===== Permissões: funções internas só para o servidor =====
REVOKE EXECUTE ON FUNCTION public.fn_executar_automacoes(), public.fn_lembretes_crediario(), public.fn_expirar_reservas(), public.fn_apurar_bonus_diario(),
  public.fn_apurar_bonus(uuid,text,date,date), public.ranking_vendedoras_core(uuid,date,date), public.fn_sugerir_look_core(uuid,uuid,integer),
  public.fn_reservar_peca_core(uuid,uuid,uuid,uuid,text,text,integer,integer,integer,text,text,uuid), public.fn_enfileirar_auto(uuid,uuid,uuid,text,text,text,jsonb),
  public.fn_enfileirar_simples(uuid,uuid,text,text,integer,timestamptz), public.fn_criar_cupom_pessoal(uuid,uuid,numeric,integer), public.fn_tenant_tem_whatsapp(uuid),
  public.trg_itens_venda_reserva_espera(), public.trg_variante_reposta()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_sugerir_look_core(uuid,uuid,integer), public.fn_reservar_peca_core(uuid,uuid,uuid,uuid,text,text,integer,integer,integer,text,text,uuid), public.fn_enfileirar_simples(uuid,uuid,text,text,integer,timestamptz), public.ranking_vendedoras_core(uuid,date,date) TO service_role;
REVOKE EXECUTE ON FUNCTION public.reservar_peca(uuid,uuid,uuid,uuid,text,text,integer,integer,integer,text), public.cancelar_reserva(uuid), public.sugerir_look(uuid,uuid,integer), public.ranking_vendedoras(uuid,date,date), public.pagar_bonus(uuid) FROM PUBLIC, anon;

-- ===== Agendamentos (horário UTC; Brasília = UTC-3) =====
SELECT cron.schedule('auto-motor-automacoes', '5 * * * *', $$SELECT public.fn_executar_automacoes()$$);
SELECT cron.schedule('auto-lembretes-crediario', '0 12 * * *', $$SELECT public.fn_lembretes_crediario()$$);
SELECT cron.schedule('auto-reservas-expirar', '*/30 * * * *', $$SELECT public.fn_expirar_reservas()$$);
SELECT cron.schedule('auto-bonus-apurar', '10 3 * * *', $$SELECT public.fn_apurar_bonus_diario()$$);
