CREATE OR REPLACE FUNCTION public.finalizar_venda(_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _tenant_id uuid; _loja_id uuid; _vendedor_id uuid; _cliente_id uuid; _sessao_id uuid;
  _cupom_id uuid; _observacao text;
  _idempotency_key uuid;
  _existing record;
  _existing_pag integer; _existing_credito integer; _existing_desc_cupom integer;
  _existing_troco integer;
  _venda_id uuid; _numero text;
  _subtotal_bruto integer := 0;
  _subtotal_liquido integer := 0;
  _desconto_itens integer := 0;
  _desconto_manual integer := 0;
  _desconto_cupom integer := 0;
  _desconto_total integer := 0;
  _total integer := 0;
  _soma_pag integer := 0;
  _troco_total integer := 0;
  _item jsonb; _pag jsonb; _vend jsonb;
  _variante record; _cupom record; _taxa_row record; _sessao record;
  _qtd integer; _preco integer; _bruto integer; _desc_item integer; _liq integer;
  _desc_tipo text; _desc_val numeric;
  _desc_manual_tipo text; _desc_manual_val numeric;
  _forma text; _valor integer; _parcelas integer; _taxa integer;
  _valor_recebido integer; _troco integer;
  _maq_nome text; _taxa_pct numeric; _taxa_fixa integer;
  _metodo text;
  _saldo_atual integer; _credito_usado integer := 0;
  _tenant_com_default numeric;
  _vendedor_member_pct numeric;
  _vendedor_pct numeric;
  _vendedor_uid uuid;
  _sum_pct numeric := 0;
  _comissao_valor integer;
  _comissao_total integer := 0;
  _vendedores jsonb;
  _pontos_ganhos integer; _motivo text; _fid_tipo text; _fid_valor numeric; _cashback_cents integer;
  _formas_validas text[] := ARRAY['dinheiro','pix','debito','credito','credito_vista','credito_parcelado','credito_loja','credito_carteira','saldo_troca','crediario','transferencia','boleto'];
  _sem_taxa text[] := ARRAY['dinheiro','credito_loja','credito_carteira','saldo_troca','crediario','transferencia','boleto'];
  -- V-39: boleto sai da lista de formas que geram movimento de caixa físico.
  -- Continua sendo receita (lancamentos_financeiros) e vira dinheiro real só na compensação.
  _formas_caixa text[] := ARRAY['dinheiro','pix','debito','credito','credito_vista','credito_parcelado'];
  _iter_i integer;
  _upd_rows integer;
  _tem_pag_caixa boolean := false;
  _forma_check text;
  _parcela_base integer;
  _parcela_valor integer;
  -- V-40: checagem de limite de crédito.
  _crediario_solicitado integer := 0;
  _saldo_devedor integer := 0;
  _limite_credito integer;
  _tenant_limite_default integer;
  -- V-XX: teto de desconto manual por cargo (role_discount_limits).
  _caller_role text;
  _desc_teto_pct numeric;
  _desc_manual_pct numeric;

BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado'; END IF;

  _tenant_id := (_payload->>'tenant_id')::uuid;
  IF _tenant_id IS NULL THEN RAISE EXCEPTION 'tenant_id é obrigatório'; END IF;
  PERFORM public.assert_tenant_member(_tenant_id);

  _idempotency_key := NULLIF(_payload->>'idempotency_key','')::uuid;

  IF _idempotency_key IS NOT NULL THEN
    SELECT id, subtotal, desconto, total
      INTO _existing
      FROM public.vendas
     WHERE tenant_id = _tenant_id AND idempotency_key = _idempotency_key
     LIMIT 1;
    IF FOUND THEN
      SELECT COALESCE(SUM(valor),0), COALESCE(SUM(troco),0)
        INTO _existing_pag, _existing_troco
        FROM public.pagamentos_venda WHERE venda_id = _existing.id AND tenant_id = _tenant_id;
      SELECT COALESCE(SUM(valor),0) INTO _existing_credito
        FROM public.credito_movimentos
       WHERE venda_id = _existing.id AND tenant_id = _tenant_id AND tipo = 'saida';
      SELECT COALESCE(SUM(discount_amount),0) INTO _existing_desc_cupom
        FROM public.cupom_usos WHERE venda_id = _existing.id AND tenant_id = _tenant_id;
      _numero := '#' || upper(right(_existing.id::text, 8));
      RETURN jsonb_build_object(
        'ok', true,
        'venda_id', _existing.id,
        'numero', _numero,
        'subtotal', _existing.subtotal,
        'desconto', _existing.desconto,
        'desconto_cupom', _existing_desc_cupom,
        'total', _existing.total,
        'pagamentos_total', _existing_pag,
        'credito_usado', _existing_credito,
        'troco', COALESCE(_existing_troco,0),
        'idempotent_replay', true
      );
    END IF;
  END IF;

  _loja_id     := (_payload->>'loja_id')::uuid;
  _cliente_id  := NULLIF(_payload->>'cliente_id','')::uuid;
  _sessao_id   := NULLIF(_payload->>'sessao_id','')::uuid;
  _cupom_id    := NULLIF(_payload->>'cupom_id','')::uuid;
  _observacao  := _payload->>'observacao';

  IF NOT EXISTS (SELECT 1 FROM public.lojas WHERE id=_loja_id AND tenant_id=_tenant_id) THEN
    RAISE EXCEPTION 'Loja não pertence ao tenant';
  END IF;
  IF _cliente_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.clientes WHERE id=_cliente_id AND tenant_id=_tenant_id
  ) THEN RAISE EXCEPTION 'Cliente não pertence ao tenant'; END IF;

  -- Vendedores: aceita vendedores[] com rateio, ou fallback para vendedor_id único = 100%.
  _vendedores := _payload->'vendedores';
  IF _vendedores IS NULL OR jsonb_array_length(_vendedores) = 0 THEN
    _vendedor_id := NULLIF(_payload->>'vendedor_id','')::uuid;
    IF _vendedor_id IS NULL THEN
      RAISE EXCEPTION 'Nenhum vendedor informado (envie vendedores[] ou vendedor_id)';
    END IF;
    _vendedores := jsonb_build_array(
      jsonb_build_object('id', _vendedor_id::text, 'percentual', 100)
    );
  END IF;

  FOR _vend IN SELECT * FROM jsonb_array_elements(_vendedores) LOOP
    _vendedor_uid := NULLIF(_vend->>'id','')::uuid;
    _vendedor_pct := COALESCE((_vend->>'percentual')::numeric, 0);
    IF _vendedor_uid IS NULL THEN RAISE EXCEPTION 'Vendedor sem id no rateio'; END IF;
    IF _vendedor_pct <= 0 THEN RAISE EXCEPTION 'Percentual inválido para vendedor %', _vendedor_uid; END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.tenant_members
       WHERE user_id=_vendedor_uid AND tenant_id=_tenant_id AND COALESCE(ativo,true)=true
    ) THEN RAISE EXCEPTION 'Vendedor % não pertence a este tenant', _vendedor_uid; END IF;
    _sum_pct := _sum_pct + _vendedor_pct;
  END LOOP;

  IF abs(_sum_pct - 100) > 0.01 THEN
    RAISE EXCEPTION 'Soma dos percentuais dos vendedores deve ser 100 (recebido: %)', _sum_pct;
  END IF;

  _vendedor_id := (jsonb_array_element(_vendedores, 0)->>'id')::uuid;

  -- Cupom: consumo atômico com validação de status/validade/uso.
  IF _cupom_id IS NOT NULL THEN
    UPDATE public.cupons
       SET usage_count = COALESCE(usage_count,0) + 1,
           updated_at = now()
     WHERE id = _cupom_id
       AND tenant_id = _tenant_id
       AND COALESCE(status,'active') = 'active'
       AND (usage_limit IS NULL OR COALESCE(usage_count,0) < usage_limit)
       AND (validity_date IS NULL OR validity_date >= CURRENT_DATE)
     RETURNING * INTO _cupom;
    GET DIAGNOSTICS _upd_rows = ROW_COUNT;
    IF _upd_rows = 0 THEN
      RAISE EXCEPTION 'Cupom inválido, expirado ou esgotado';
    END IF;
  END IF;

  INSERT INTO public.vendas(
    tenant_id,loja_id,cliente_id,vendedor_id,sessao_id,
    subtotal,desconto,total,status,cupom_id,observacao,idempotency_key
  ) VALUES (
    _tenant_id,_loja_id,_cliente_id,_vendedor_id,_sessao_id,
    0,0,0,'finalizada',_cupom_id,_observacao,_idempotency_key
  ) RETURNING id INTO _venda_id;

  IF jsonb_array_length(COALESCE(_payload->'itens','[]'::jsonb)) = 0 THEN
    RAISE EXCEPTION 'Venda sem itens';
  END IF;

  FOR _item IN SELECT * FROM jsonb_array_elements(_payload->'itens') LOOP
    _qtd := (_item->>'quantidade')::integer;
    IF _qtd IS NULL OR _qtd <= 0 THEN RAISE EXCEPTION 'Quantidade inválida em item'; END IF;

    -- Preço vem SEMPRE do banco. Ignora qualquer preco_unitario do payload.
    SELECT v.*, p.preco_venda AS produto_preco, p.ativo AS produto_ativo, p.tenant_id AS produto_tenant
      INTO _variante
      FROM public.produto_variantes v
      JOIN public.produtos p ON p.id = v.produto_id
      WHERE v.id = (_item->>'variante_id')::uuid AND v.tenant_id = _tenant_id
      FOR UPDATE OF v;

    IF NOT FOUND THEN RAISE EXCEPTION 'Variante não encontrada ou não pertence ao tenant'; END IF;
    IF _variante.produto_tenant <> _tenant_id THEN RAISE EXCEPTION 'Produto não pertence ao tenant'; END IF;
    IF COALESCE(_variante.produto_ativo,false) = false THEN
      RAISE EXCEPTION 'Produto inativo não pode ser vendido';
    END IF;
    IF (_item->>'produto_id')::uuid <> _variante.produto_id THEN
      RAISE EXCEPTION 'Variante não corresponde ao produto informado';
    END IF;

    _preco := COALESCE(_variante.produto_preco, 0);
    IF _preco <= 0 THEN RAISE EXCEPTION 'Produto sem preço cadastrado'; END IF;

    _bruto := _preco * _qtd;

    _desc_tipo := COALESCE(_item->>'desconto_tipo','percent');
    _desc_val  := COALESCE((_item->>'desconto_valor')::numeric, 0);
    IF _desc_val < 0 THEN RAISE EXCEPTION 'Desconto do item não pode ser negativo'; END IF;

    IF _desc_tipo = 'percent' THEN
      IF _desc_val > 100 THEN RAISE EXCEPTION 'Desconto do item não pode ser maior que o subtotal'; END IF;
      _desc_item := floor(_bruto * _desc_val / 100.0)::integer;
    ELSE
      _desc_item := (_desc_val*100)::integer;
      IF _desc_item > _bruto THEN RAISE EXCEPTION 'Desconto do item não pode ser maior que o subtotal'; END IF;
    END IF;
    _liq := _bruto - _desc_item;

    UPDATE public.produto_variantes
       SET estoque = estoque - _qtd
     WHERE id = _variante.id
       AND tenant_id = _tenant_id
       AND estoque >= _qtd;
    GET DIAGNOSTICS _upd_rows = ROW_COUNT;
    IF _upd_rows = 0 THEN
      RAISE EXCEPTION 'Estoque insuficiente para a variante %', _variante.id;
    END IF;

    INSERT INTO public.itens_venda(tenant_id,venda_id,produto_id,variante_id,quantidade,preco_unitario,subtotal,desconto,total)
      VALUES (_tenant_id,_venda_id,_variante.produto_id,_variante.id,_qtd,_preco,_bruto,_desc_item,_liq);

    INSERT INTO public.movimentacoes_estoque(tenant_id,loja_id,variante_id,tipo,quantidade,motivo)
      VALUES (_tenant_id,_loja_id,_variante.id,'saida',_qtd,'Venda #'||_venda_id);

    _subtotal_bruto   := _subtotal_bruto + _bruto;
    _subtotal_liquido := _subtotal_liquido + _liq;
    _desconto_itens   := _desconto_itens + _desc_item;
  END LOOP;

  _desc_manual_tipo := COALESCE(_payload->>'desconto_tipo','reais');
  _desc_manual_val  := COALESCE((_payload->>'desconto_valor')::numeric, 0);
  IF _desc_manual_val < 0 THEN RAISE EXCEPTION 'Desconto da venda não pode ser negativo'; END IF;

  IF _desc_manual_tipo = 'percent' THEN
    IF _desc_manual_val > 100 THEN RAISE EXCEPTION 'Desconto da venda não pode ser maior que o subtotal'; END IF;
    _desconto_manual := floor(_subtotal_liquido * _desc_manual_val / 100.0)::integer;
  ELSE
    _desconto_manual := (_desc_manual_val*100)::integer;
    IF _desconto_manual > _subtotal_liquido THEN RAISE EXCEPTION 'Desconto da venda não pode ser maior que o subtotal'; END IF;
  END IF;

  -- V-XX: teto de desconto manual por cargo. Busca role do chamador em tenant_members
  -- e compara o % de desconto manual efetivo contra role_discount_limits do tenant.
  IF _desconto_manual > 0 AND _subtotal_liquido > 0 THEN
    SELECT role INTO _caller_role
      FROM public.tenant_members
     WHERE user_id = auth.uid() AND tenant_id = _tenant_id AND ativo = true
     ORDER BY created_at ASC LIMIT 1;
    IF _caller_role IS NOT NULL THEN
      SELECT desconto_max_percentual INTO _desc_teto_pct
        FROM public.role_discount_limits
       WHERE tenant_id = _tenant_id AND role = _caller_role
       LIMIT 1;
      IF _desc_teto_pct IS NOT NULL THEN
        _desc_manual_pct := (_desconto_manual::numeric / _subtotal_liquido::numeric) * 100.0;
        IF _desc_manual_pct > _desc_teto_pct + 0.0001 THEN
          RAISE EXCEPTION 'Desconto manual (%%%) excede o limite do cargo % (%%%)',
            round(_desc_manual_pct,2), _caller_role, round(_desc_teto_pct,2);

        END IF;
      END IF;
    END IF;
  END IF;



  IF _cupom_id IS NOT NULL THEN
    IF _cupom.min_purchase IS NOT NULL
       AND _subtotal_liquido < ((_cupom.min_purchase)*100)::integer THEN
      RAISE EXCEPTION 'Compra mínima para o cupom não atingida (mínimo: %)', _cupom.min_purchase;
    END IF;
    IF _cupom.discount_type = 'percentage' THEN
      _desconto_cupom := floor(_subtotal_liquido * COALESCE(_cupom.discount_value,0) / 100.0)::integer;
    ELSE
      _desconto_cupom := (COALESCE(_cupom.discount_value,0)*100)::integer;
    END IF;
    _desconto_cupom := least(_desconto_cupom, greatest(_subtotal_liquido - _desconto_manual, 0));
  END IF;

  _desconto_total := _desconto_itens + _desconto_manual + _desconto_cupom;
  _total := _subtotal_liquido - _desconto_manual - _desconto_cupom;
  IF _total < 0 THEN _total := 0; END IF;

  IF jsonb_array_length(COALESCE(_payload->'pagamentos','[]'::jsonb)) = 0 THEN
    RAISE EXCEPTION 'Venda sem pagamentos';
  END IF;

  -- V-40: soma o total pedido em crediário e valida contra o limite do cliente
  -- (ou default do tenant). Locka o cliente antes de somar o saldo devedor
  -- para evitar que dois caixas simultâneos furem o limite.
  FOR _pag IN SELECT * FROM jsonb_array_elements(_payload->'pagamentos') LOOP
    IF (_pag->>'forma_pagamento') = 'crediario' THEN
      _crediario_solicitado := _crediario_solicitado + COALESCE((_pag->>'valor')::integer, 0);
    END IF;
  END LOOP;

  IF _crediario_solicitado > 0 THEN
    IF _cliente_id IS NULL THEN
      RAISE EXCEPTION 'Crediário exige cliente selecionado';
    END IF;

    SELECT limite_credito INTO _limite_credito
      FROM public.clientes
     WHERE id = _cliente_id AND tenant_id = _tenant_id
     FOR UPDATE;

    SELECT limite_credito_default INTO _tenant_limite_default
      FROM public.tenants WHERE id = _tenant_id;

    -- Prioridade: limite do cliente > default do tenant. NULL em ambos = ilimitado.
    IF _limite_credito IS NULL THEN
      _limite_credito := _tenant_limite_default;
    END IF;

    IF _limite_credito IS NOT NULL THEN
      SELECT COALESCE(SUM(valor), 0) INTO _saldo_devedor
        FROM public.crediario_parcelas
       WHERE cliente_id = _cliente_id
         AND tenant_id = _tenant_id
         AND status IN ('pendente','enviado','vencido');

      IF (_saldo_devedor + _crediario_solicitado) > _limite_credito THEN
        RAISE EXCEPTION
          'Limite de crédito excedido (limite: %, em aberto: %, solicitado: %)',
          _limite_credito, _saldo_devedor, _crediario_solicitado;
      END IF;
    END IF;
  END IF;

  FOR _pag IN SELECT * FROM jsonb_array_elements(_payload->'pagamentos') LOOP
    _forma_check := _pag->>'forma_pagamento';
    IF _forma_check = 'credito_carteira' THEN _forma_check := 'credito_loja'; END IF;
    IF _forma_check = ANY(_formas_caixa) THEN
      _tem_pag_caixa := true;
      EXIT;
    END IF;
  END LOOP;

  IF _tem_pag_caixa THEN
    IF _sessao_id IS NULL THEN
      RAISE EXCEPTION 'Sessão de caixa obrigatória para pagamentos em dinheiro/pix/cartão';
    END IF;
    SELECT * INTO _sessao
      FROM public.caixa_sessoes
     WHERE id = _sessao_id
       AND tenant_id = _tenant_id
       AND loja_id = _loja_id
       AND status = 'aberto'
     FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Sessão de caixa inválida ou fechada para esta loja';
    END IF;
  END IF;

  FOR _pag IN SELECT * FROM jsonb_array_elements(_payload->'pagamentos') LOOP
    _forma := _pag->>'forma_pagamento';
    IF _forma = 'credito_carteira' THEN _forma := 'credito_loja'; END IF;
    IF NOT (_forma = ANY(_formas_validas)) THEN RAISE EXCEPTION 'Forma de pagamento inválida: %', _forma; END IF;

    _valor := (_pag->>'valor')::integer;
    IF _valor IS NULL OR _valor <= 0 THEN RAISE EXCEPTION 'Valor de pagamento inválido'; END IF;

    _valor_recebido := NULLIF(_pag->>'valor_recebido','')::integer;
    _troco := 0;
    IF _valor_recebido IS NOT NULL THEN
      IF _forma <> 'dinheiro' THEN
        RAISE EXCEPTION 'valor_recebido só é permitido em pagamento em dinheiro';
      END IF;
      IF _valor_recebido < _valor THEN
        RAISE EXCEPTION 'Valor recebido (%) menor que o valor do pagamento em dinheiro (%)', _valor_recebido, _valor;
      END IF;
      _troco := _valor_recebido - _valor;
    END IF;

    _parcelas := COALESCE((_pag->>'parcelas')::integer, 1);
    IF _parcelas IS NULL OR _parcelas < 1 OR _parcelas > 36 THEN
      RAISE EXCEPTION 'Número de parcelas inválido (recebido: %). Deve ser entre 1 e 36.', _parcelas;
    END IF;
    IF _forma NOT IN ('credito','credito_parcelado','crediario') THEN _parcelas := 1; END IF;

    IF _forma IN ('credito','credito_vista','credito_parcelado','credito_loja','saldo_troca','crediario')
       AND _cliente_id IS NULL THEN
      RAISE EXCEPTION 'Forma % exige cliente selecionado', _forma;
    END IF;

    _maq_nome := NULL; _taxa_pct := NULL; _taxa_fixa := NULL; _taxa := 0;

    IF NOT (_forma = ANY(_sem_taxa)) THEN
      _maq_nome := NULLIF(_pag->>'maquininha_nome','');
      IF _maq_nome IS NOT NULL THEN
        _metodo := CASE
          WHEN _forma = 'pix'                THEN 'pix'
          WHEN _forma = 'debito'             THEN 'debito'
          WHEN _forma IN ('credito_vista')   THEN 'credito_vista'
          WHEN _forma IN ('credito','credito_parcelado') AND _parcelas <= 1 THEN 'credito_vista'
          WHEN _forma IN ('credito','credito_parcelado') THEN 'credito_parcelado'
          ELSE _forma
        END;

        SELECT taxa_porcentagem, taxa_fixa_centavos
          INTO _taxa_row
          FROM public.financeiro_taxas_maquininhas
         WHERE tenant_id = _tenant_id
           AND nome_maquininha = _maq_nome
           AND metodo = _metodo
           AND COALESCE(ativo,true) = true
           AND (_metodo <> 'credito_parcelado' OR COALESCE(parcelas,1) >= _parcelas)
         ORDER BY CASE WHEN _metodo='credito_parcelado' THEN COALESCE(parcelas,1) END ASC
         LIMIT 1;

        IF FOUND THEN
          _taxa_pct  := _taxa_row.taxa_porcentagem;
          _taxa_fixa := COALESCE(_taxa_row.taxa_fixa_centavos, 0);
          _taxa := floor(_valor * COALESCE(_taxa_pct,0) / 100.0)::integer + _taxa_fixa;
        END IF;
      END IF;
    END IF;

    INSERT INTO public.pagamentos_venda(
      tenant_id,venda_id,forma_pagamento,valor,parcelas,taxa_valor,
      maquininha_nome,taxa_porcentagem_aplicada,taxa_fixa_aplicada_centavos,
      valor_recebido,troco
    ) VALUES (
      _tenant_id,_venda_id,_forma,_valor,_parcelas,_taxa,
      _maq_nome,_taxa_pct,_taxa_fixa,
      _valor_recebido,_troco
    );

    IF _forma IN ('credito_loja','saldo_troca') THEN
      SELECT COALESCE(saldo,0) INTO _saldo_atual FROM public.credito_cliente
        WHERE tenant_id=_tenant_id AND cliente_id=_cliente_id FOR UPDATE;
      IF _saldo_atual IS NULL THEN _saldo_atual := 0; END IF;
      IF _valor > _saldo_atual THEN
        RAISE EXCEPTION 'Saldo insuficiente para % — disponível: %, solicitado: %', _forma, _saldo_atual, _valor;
      END IF;
      _motivo := CASE WHEN _forma='saldo_troca'
                      THEN 'Saldo de troca - Venda #'||_venda_id
                      ELSE 'Crédito da loja - Venda #'||_venda_id END;
      INSERT INTO public.credito_movimentos(tenant_id,cliente_id,venda_id,valor,tipo,motivo)
        VALUES (_tenant_id,_cliente_id,_venda_id,_valor,'saida',_motivo);
      _credito_usado := _credito_usado + _valor;
    ELSIF _forma = 'crediario' THEN
      _parcela_base := _valor / _parcelas;
      FOR _iter_i IN 1.._parcelas LOOP
        IF _iter_i = _parcelas THEN
          _parcela_valor := _valor - (_parcela_base * (_parcelas - 1));
        ELSE
          _parcela_valor := _parcela_base;
        END IF;
        INSERT INTO public.crediario_parcelas(
          tenant_id,cliente_id,venda_id,valor,numero_parcela,data_vencimento,status
        ) VALUES (
          _tenant_id,_cliente_id,_venda_id,_parcela_valor,_iter_i,
          (CURRENT_DATE + (_iter_i || ' months')::interval)::date,'pendente'
        );
      END LOOP;
    END IF;

    -- V-39: boleto não entra em caixa_movimentacoes (não é dinheiro físico).
    -- Discrimina natureza física: 'venda_dinheiro' vs 'venda_eletronica' (pix/débito/crédito)
    -- para que fechar_caixa só conte dinheiro físico no esperado da gaveta.
    IF _forma = ANY(_formas_caixa) AND _sessao_id IS NOT NULL THEN
      INSERT INTO public.caixa_movimentacoes(tenant_id,loja_id,sessao_id,tipo,valor,descricao)
        VALUES (
          _tenant_id,_loja_id,_sessao_id,
          CASE WHEN _forma = 'dinheiro' THEN 'venda_dinheiro' ELSE 'venda_eletronica' END,
          _valor,
          'Venda #'||_venda_id||' ('||_forma||')'
        );
    END IF;

    _soma_pag := _soma_pag + _valor;
    _troco_total := _troco_total + _troco;
  END LOOP;

  IF _soma_pag <> _total THEN
    RAISE EXCEPTION 'Pagamentos não fecham com o total da venda (total: %, pagamentos: %)', _total, _soma_pag;
  END IF;

  UPDATE public.vendas SET subtotal = _subtotal_bruto, desconto = _desconto_total, total = _total
    WHERE id = _venda_id AND tenant_id = _tenant_id;

  SELECT COALESCE(comissao_percentual_default, 5)
    INTO _tenant_com_default
    FROM public.tenants WHERE id = _tenant_id;

  FOR _vend IN SELECT * FROM jsonb_array_elements(_vendedores) LOOP
    _vendedor_uid := (_vend->>'id')::uuid;
    _vendedor_pct := (_vend->>'percentual')::numeric;

    SELECT comissao_percentual INTO _vendedor_member_pct
      FROM public.tenant_members
     WHERE user_id = _vendedor_uid AND tenant_id = _tenant_id;

    _comissao_valor := floor(
      _total::numeric
      * (_vendedor_pct / 100.0)
      * (COALESCE(_vendedor_member_pct, _tenant_com_default, 5) / 100.0)
    )::integer;

    INSERT INTO public.comissoes(tenant_id, vendedor_id, venda_id, valor, status)
      VALUES (_tenant_id, _vendedor_uid, _venda_id, _comissao_valor, 'pendente');

    _comissao_total := _comissao_total + _comissao_valor;
  END LOOP;

  IF _cliente_id IS NOT NULL THEN
    IF public.check_feature(_tenant_id,'fidelidade') THEN
      -- Fonte: configuracoes_fidelidade, a tabela usada pela tela /app/fidelidade.
      SELECT
        modo_fidelidade,
        CASE
          WHEN modo_fidelidade = 'cashback' THEN COALESCE(cashback_percentual, 0)
          ELSE COALESCE(pontos_por_real, 0)
        END
        INTO _fid_tipo, _fid_valor
        FROM public.configuracoes_fidelidade
        WHERE tenant_id = _tenant_id
        ORDER BY updated_at DESC NULLS LAST
        LIMIT 1;
      IF FOUND AND _fid_valor > 0 THEN
        IF _fid_tipo = 'pontos' THEN
          _pontos_ganhos := floor((_total/100.0) * _fid_valor)::integer;
          IF _pontos_ganhos > 0 THEN
            INSERT INTO public.fidelidade_movimentos(tenant_id,cliente_id,venda_id,pontos,descricao)
              VALUES (_tenant_id,_cliente_id,_venda_id,_pontos_ganhos,'Pontos ganhos na Venda #'||_venda_id);
          END IF;
        ELSIF _fid_tipo = 'cashback' THEN
          _cashback_cents := floor(_total * (_fid_valor/100.0))::integer;
          IF _cashback_cents > 0 THEN
            INSERT INTO public.credito_movimentos(tenant_id,cliente_id,venda_id,tipo,valor,motivo)
              VALUES (_tenant_id,_cliente_id,_venda_id,'entrada',_cashback_cents,'Cashback da Venda #'||_venda_id);
          END IF;
        END IF;
      END IF;
    END IF;

    UPDATE public.clientes SET
      total_compras=COALESCE(total_compras,0)+_total,
      vendas_count=COALESCE(vendas_count,0)+1,
      ticket_medio=round(((COALESCE(total_compras,0)+_total)::numeric)/(COALESCE(vendas_count,0)+1))::integer,
      ultima_compra=now(), updated_at=now()
    WHERE id=_cliente_id AND tenant_id=_tenant_id;
    INSERT INTO public.interacoes_cliente(tenant_id,cliente_id,vendedor_id,tipo,detalhes)
      VALUES (_tenant_id,_cliente_id,_vendedor_id,'venda','Venda finalizada no PDV. Cupom #'||_venda_id);

    -- Segmento do cliente. O trigger trg_segmento_cliente_pos_venda roda no
    -- AFTER INSERT de vendas, quando a linha ainda está com total = 0 — o valor
    -- desta venda não entrava na conta e o segmento saía errado (ex.: cliente
    -- não virava VIP). Aqui os totais já foram gravados, então recalculamos com
    -- o número correto. Roda como definer, sem depender do GRANT a authenticated.
    PERFORM public.atualizar_segmento_cliente(_cliente_id);
  END IF;

  -- Receita reconhecida apenas sobre o que entrou (à vista). O crediário vira
  -- receita conforme cada parcela é baixada em baixar_parcela_crediario — senão
  -- conta duas vezes no DRE.
  IF (_total - _crediario_solicitado) > 0 THEN
    INSERT INTO public.lancamentos_financeiros(tenant_id,tipo,valor,descricao,categoria,data_pagamento,venda_id)
      VALUES (_tenant_id,'receita',_total - _crediario_solicitado,'Venda #'||_venda_id,'Vendas PDV',now(),_venda_id);
  END IF;

  IF _cupom_id IS NOT NULL THEN
    INSERT INTO public.cupom_usos(tenant_id,cupom_id,cliente_id,venda_id,discount_amount)
      VALUES (_tenant_id,_cupom.id,_cliente_id,_venda_id,_desconto_cupom);
  END IF;

  _numero := '#' || upper(right(_venda_id::text, 8));

  RETURN jsonb_build_object(
    'ok', true, 'venda_id', _venda_id, 'numero', _numero,
    'subtotal', _subtotal_bruto, 'desconto', _desconto_total,
    'desconto_cupom', _desconto_cupom, 'total', _total,
    'pagamentos_total', _soma_pag, 'credito_usado', _credito_usado,
    'troco', _troco_total,
    'comissao_total', _comissao_total,
    'vendedores_count', jsonb_array_length(_vendedores)
  );
END;
$function$;
