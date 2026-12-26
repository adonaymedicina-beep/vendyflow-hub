-- Auditoria 26/12/2026 — P2 (devolução), P3 (DRE), P4 (cupom), P5 (estorno com caixa fechado),
-- P6 (motivo + permissão no cancelamento), P7 (validação de produto).

-- ---------- helper de perfil ----------
CREATE OR REPLACE FUNCTION public.fn_exigir_papel(_tenant uuid, _papeis text[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE r text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Operação requer autenticação' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF public.is_platform_admin() OR public.is_superadmin() THEN RETURN; END IF;
  SELECT role INTO r FROM public.tenant_members
   WHERE user_id = auth.uid() AND tenant_id = _tenant AND COALESCE(ativo, true) = true LIMIT 1;
  IF r IS NULL OR NOT (r = ANY(_papeis)) THEN
    RAISE EXCEPTION 'Permissão insuficiente: requer perfil %', array_to_string(_papeis, ' ou ')
      USING ERRCODE = 'insufficient_privilege';
  END IF;
END $fn$;
REVOKE ALL ON FUNCTION public.fn_exigir_papel(uuid, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_exigir_papel(uuid, text[]) TO authenticated;

-- ---------- P2: devolução ----------
CREATE TABLE IF NOT EXISTS public.troca_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  troca_id uuid NOT NULL REFERENCES public.trocas(id) ON DELETE CASCADE,
  venda_id uuid,
  variante_id uuid,
  quantidade integer NOT NULL CHECK (quantidade > 0),
  preco_unitario integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_troca_itens_venda_variante ON public.troca_itens (venda_id, variante_id);
CREATE INDEX IF NOT EXISTS idx_troca_itens_troca ON public.troca_itens (troca_id);
ALTER TABLE public.troca_itens ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS troca_itens_select ON public.troca_itens;
CREATE POLICY troca_itens_select ON public.troca_itens FOR SELECT TO authenticated
  USING (tenant_id = public.my_tenant_id());

CREATE OR REPLACE FUNCTION public.processar_devolucao(_troca_id uuid, _itens jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE
  v_troca public.trocas%ROWTYPE;
  v_valor_credito integer := 0;
  v_restante integer;
  v_abatido integer := 0;
  v_credito_loja integer := 0;
  v_item jsonb; v_variante_id uuid; v_qtd integer; v_preco integer;
  v_venda_qtd integer; v_venda_preco integer; v_ja integer;
  v_loja_id uuid; v_venda_status text; v_parc record;
BEGIN
  SELECT * INTO v_troca FROM public.trocas WHERE id = _troca_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'troca_nao_encontrada' USING ERRCODE = 'P0002'; END IF;
  PERFORM public.assert_tenant_member(v_troca.tenant_id);
  IF v_troca.status = 'concluida' THEN RAISE EXCEPTION 'devolucao_ja_processada' USING ERRCODE = 'P0001'; END IF;
  IF _itens IS NULL OR jsonb_typeof(_itens) <> 'array' OR jsonb_array_length(_itens) = 0 THEN
    RAISE EXCEPTION 'itens_invalidos' USING ERRCODE = 'P0001';
  END IF;

  IF v_troca.venda_id IS NOT NULL THEN
    SELECT loja_id, status INTO v_loja_id, v_venda_status FROM public.vendas
     WHERE id = v_troca.venda_id AND tenant_id = v_troca.tenant_id FOR UPDATE;
    IF v_venda_status = 'cancelada' THEN
      RAISE EXCEPTION 'venda_cancelada_nao_aceita_devolucao' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(_itens) LOOP
    v_variante_id := NULLIF(v_item->>'variante_id','')::uuid;
    v_qtd   := COALESCE((v_item->>'quantidade')::integer, 0);
    v_preco := COALESCE((v_item->>'preco_unitario')::integer, 0);
    IF v_qtd <= 0 OR v_preco < 0 THEN RAISE EXCEPTION 'item_invalido' USING ERRCODE = 'P0001'; END IF;

    IF v_troca.venda_id IS NOT NULL AND v_variante_id IS NOT NULL THEN
      SELECT SUM(quantidade), MAX(preco_unitario) INTO v_venda_qtd, v_venda_preco
        FROM public.itens_venda
       WHERE venda_id = v_troca.venda_id AND tenant_id = v_troca.tenant_id AND variante_id = v_variante_id;
      IF v_venda_qtd IS NULL THEN RAISE EXCEPTION 'item_nao_pertence_a_venda' USING ERRCODE = 'P0001'; END IF;

      -- P2: o que já foi devolvido desta venda/variante em outras trocas conta no limite.
      SELECT COALESCE(SUM(quantidade), 0) INTO v_ja FROM public.troca_itens
       WHERE venda_id = v_troca.venda_id AND tenant_id = v_troca.tenant_id AND variante_id = v_variante_id;
      IF v_qtd + v_ja > v_venda_qtd THEN
        RAISE EXCEPTION 'quantidade_maior_que_a_vendida (vendida: %, ja devolvida: %, pedida: %)', v_venda_qtd, v_ja, v_qtd
          USING ERRCODE = 'P0001';
      END IF;
      IF v_preco > COALESCE(v_venda_preco, 0) THEN v_preco := COALESCE(v_venda_preco, 0); END IF;
    END IF;

    v_valor_credito := v_valor_credito + (v_preco * v_qtd);

    IF v_variante_id IS NOT NULL THEN
      UPDATE public.produto_variantes SET estoque = COALESCE(estoque, 0) + v_qtd
       WHERE id = v_variante_id AND tenant_id = v_troca.tenant_id;
      IF v_loja_id IS NOT NULL THEN
        INSERT INTO public.movimentacoes_estoque(tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
        VALUES (v_troca.tenant_id, v_loja_id, v_variante_id, 'entrada', v_qtd,
                'Devolução - Troca #' || substr(v_troca.id::text, 1, 8));
      END IF;
      INSERT INTO public.troca_itens(tenant_id, troca_id, venda_id, variante_id, quantidade, preco_unitario)
      VALUES (v_troca.tenant_id, v_troca.id, v_troca.venda_id, v_variante_id, v_qtd, v_preco);
    END IF;
  END LOOP;

  -- Crediário em aberto da venda é abatido antes de gerar crédito de loja.
  v_restante := v_valor_credito;
  IF v_troca.venda_id IS NOT NULL AND v_restante > 0 THEN
    FOR v_parc IN
      SELECT id, valor::integer AS valor FROM public.crediario_parcelas
       WHERE venda_id = v_troca.venda_id AND tenant_id = v_troca.tenant_id
         AND status::text IN ('pendente','enviado','vencido')
       ORDER BY numero_parcela DESC FOR UPDATE
    LOOP
      EXIT WHEN v_restante <= 0;
      IF v_parc.valor <= v_restante THEN
        UPDATE public.crediario_parcelas SET status = 'cancelado', updated_at = now() WHERE id = v_parc.id;
        v_restante := v_restante - v_parc.valor;
        v_abatido := v_abatido + v_parc.valor;
      ELSE
        UPDATE public.crediario_parcelas SET valor = v_parc.valor - v_restante, updated_at = now() WHERE id = v_parc.id;
        v_abatido := v_abatido + v_restante;
        v_restante := 0;
      END IF;
    END LOOP;
  END IF;
  v_credito_loja := v_restante;

  IF v_troca.cliente_id IS NOT NULL AND v_credito_loja > 0 THEN
    INSERT INTO public.credito_movimentos (tenant_id, cliente_id, venda_id, tipo, valor, motivo)
    VALUES (v_troca.tenant_id, v_troca.cliente_id, v_troca.venda_id, 'entrada', v_credito_loja,
            'Crédito por ' || v_troca.tipo || ' - Troca #' || substr(v_troca.id::text, 1, 8));
  END IF;

  IF v_troca.venda_id IS NOT NULL AND v_credito_loja > 0 THEN
    INSERT INTO public.lancamentos_financeiros(tenant_id, tipo, valor, descricao, categoria, data_pagamento, venda_id)
    VALUES (v_troca.tenant_id, 'receita', -v_credito_loja,
            'Estorno devolução - Troca #' || substr(v_troca.id::text, 1, 8), 'Vendas PDV', now(), v_troca.venda_id);
  END IF;

  UPDATE public.trocas SET status = 'concluida', valor_credito = v_valor_credito,
         processada_em = now(), updated_at = now() WHERE id = _troca_id;

  RETURN jsonb_build_object('troca_id', _troca_id, 'valor_credito', v_valor_credito,
                            'credito_loja', v_credito_loja, 'abatido_crediario', v_abatido);
END $fn$;

-- ---------- P3: DRE sem comissão cancelada ----------
CREATE OR REPLACE FUNCTION public.get_dre_consolidado(_tenant_id uuid, _inicio date, _fim date)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE
  _receita_bruta integer; _despesas_fixas integer; _custo_mercadoria integer;
  _impostos integer; _comissoes_total integer;
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);
  SELECT COALESCE(SUM(total), 0) INTO _receita_bruta FROM public.vendas
    WHERE tenant_id=_tenant_id AND status='finalizada' AND created_at::date BETWEEN _inicio AND _fim;
  SELECT COALESCE(SUM(valor), 0) INTO _despesas_fixas FROM public.lancamentos_financeiros
    WHERE tenant_id=_tenant_id AND tipo='despesa' AND categoria!='Estoque' AND data_vencimento BETWEEN _inicio AND _fim;
  SELECT COALESCE(SUM(valor), 0) INTO _custo_mercadoria FROM public.lancamentos_financeiros
    WHERE tenant_id=_tenant_id AND tipo='despesa' AND categoria='Estoque' AND data_vencimento BETWEEN _inicio AND _fim;
  SELECT COALESCE(SUM(c.valor), 0) INTO _comissoes_total FROM public.comissoes c
    WHERE c.tenant_id=_tenant_id AND c.status <> 'cancelada' AND c.created_at::date BETWEEN _inicio AND _fim;
  _impostos := (_receita_bruta * 0.06)::integer;
  RETURN jsonb_build_object('receita_bruta',_receita_bruta,'despesas_fixas',_despesas_fixas,
    'custo_mercadoria',_custo_mercadoria,'impostos',_impostos,'comissoes',_comissoes_total,
    'lucro_liquido',_receita_bruta-_despesas_fixas-_custo_mercadoria-_impostos-_comissoes_total);
END $fn$;

-- ---------- P4/P5/P6: cancelamento ----------
DROP FUNCTION IF EXISTS public.cancelar_venda_completo(uuid, uuid);

CREATE OR REPLACE FUNCTION public.cancelar_venda_completo(p_venda_id uuid, p_tenant_id uuid, p_motivo text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE
  v_venda public.vendas%ROWTYPE;
  v_item record; v_pag record; v_com record;
  v_sessao public.caixa_sessoes%ROWTYPE;
  v_sessao_alvo uuid;
  v_papel text;
  v_motivo text;
  v_tem_dinheiro boolean := false;
  v_pontos_estornados integer := 0;
  v_total_ativo integer := 0; v_count_ativo integer := 0; v_ultima_compra timestamptz;
  v_nota_fiscal record; v_horas_desde_emissao numeric;
  v_estorno_auto boolean := true; v_receita_reconhecida integer := 0;
BEGIN
  IF p_venda_id IS NULL OR p_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Venda e tenant são obrigatórios';
  END IF;
  PERFORM public.assert_tenant_member(p_tenant_id);

  SELECT * INTO v_venda FROM public.vendas WHERE id = p_venda_id AND tenant_id = p_tenant_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Venda não encontrada para este tenant'; END IF;
  IF v_venda.status = 'cancelada' THEN
    RETURN jsonb_build_object('ok', true, 'already_cancelled', true, 'venda_id', p_venda_id);
  END IF;

  -- P6: permissão. Admin/gerente cancelam qualquer venda. Vendedor/caixa só a PRÓPRIA venda,
  -- enquanto o caixa dela ainda está aberto.
  SELECT role INTO v_papel FROM public.tenant_members
   WHERE user_id = auth.uid() AND tenant_id = p_tenant_id AND COALESCE(ativo, true) = true LIMIT 1;
  IF NOT (public.is_platform_admin() OR public.is_superadmin() OR v_papel IN ('admin','gerente')) THEN
    IF NOT (v_venda.vendedor_id = auth.uid()
            AND EXISTS (SELECT 1 FROM public.caixa_sessoes s WHERE s.id = v_venda.sessao_id AND s.status = 'aberto')) THEN
      RAISE EXCEPTION 'Permissão insuficiente: só admin ou gerente cancela vendas de caixa já fechado ou de outra pessoa'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;

  v_motivo := COALESCE(NULLIF(btrim(p_motivo), ''), 'Cancelamento via sistema');

  SELECT id, status, data_emissao INTO v_nota_fiscal FROM public.notas_fiscais
   WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id ORDER BY created_at DESC LIMIT 1;
  IF v_nota_fiscal.id IS NOT NULL AND v_nota_fiscal.status = 'autorizada' THEN
    v_horas_desde_emissao := EXTRACT(EPOCH FROM (now() - v_nota_fiscal.data_emissao)) / 3600.0;
    IF v_horas_desde_emissao >= 24 THEN
      RAISE EXCEPTION 'Venda com NFC-e autorizada há mais de 24h — use o fluxo de Trocas/Devolução';
    ELSE
      RAISE EXCEPTION 'Cancele a NFC-e na SEFAZ antes de cancelar a venda';
    END IF;
  END IF;

  -- P5: onde registrar o estorno. Caixa da venda se ainda aberto; senão, caixa aberto da loja.
  SELECT * INTO v_sessao FROM public.caixa_sessoes WHERE id = v_venda.sessao_id;
  IF v_sessao.id IS NOT NULL AND v_sessao.status = 'aberto' THEN
    v_sessao_alvo := v_sessao.id;
  ELSE
    SELECT id INTO v_sessao_alvo FROM public.caixa_sessoes
     WHERE tenant_id = p_tenant_id AND loja_id = v_venda.loja_id AND status = 'aberto'
     ORDER BY aberto_em DESC LIMIT 1;
  END IF;
  SELECT EXISTS (SELECT 1 FROM public.pagamentos_venda
                  WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND forma_pagamento = 'dinheiro')
    INTO v_tem_dinheiro;
  IF v_tem_dinheiro AND v_sessao_alvo IS NULL THEN
    RAISE EXCEPTION 'Abra o caixa desta loja para registrar a devolução do dinheiro e cancele novamente';
  END IF;

  FOR v_item IN SELECT variante_id, quantidade FROM public.itens_venda
                 WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id LOOP
    UPDATE public.produto_variantes SET estoque = COALESCE(estoque,0) + v_item.quantidade
     WHERE id = v_item.variante_id AND tenant_id = p_tenant_id;
    INSERT INTO public.movimentacoes_estoque(tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
    VALUES (p_tenant_id, v_venda.loja_id, v_item.variante_id, 'entrada', v_item.quantidade,
            'Estorno cancelamento Venda #' || p_venda_id::text);
  END LOOP;

  IF v_sessao_alvo IS NOT NULL THEN
    FOR v_pag IN SELECT forma_pagamento, valor FROM public.pagamentos_venda
                  WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id
                    AND forma_pagamento IN ('dinheiro','pix','debito','credito','credito_vista','credito_parcelado')
    LOOP
      INSERT INTO public.caixa_movimentacoes(tenant_id, loja_id, sessao_id, tipo, valor, descricao)
      VALUES (p_tenant_id, v_venda.loja_id, v_sessao_alvo, 'estorno_cancelamento', v_pag.valor,
              'Estorno cancelamento Venda #' || p_venda_id::text || ' (' || v_pag.forma_pagamento || ')');
    END LOOP;
  END IF;

  FOR v_pag IN SELECT forma_pagamento, valor FROM public.pagamentos_venda
                WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id
                  AND forma_pagamento IN ('credito_loja','credito_carteira','saldo_troca') LOOP
    IF v_venda.cliente_id IS NOT NULL THEN
      INSERT INTO public.credito_movimentos(tenant_id, cliente_id, venda_id, valor, tipo, motivo)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, v_pag.valor, 'entrada',
              'Estorno cancelamento Venda #' || p_venda_id::text);
    END IF;
  END LOOP;

  UPDATE public.crediario_parcelas SET status = 'cancelado', updated_at = now()
   WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND status = 'pendente';

  -- Comissão pendente é cancelada; comissão já paga gera desconto (valor negativo) a abater.
  UPDATE public.comissoes SET status = 'cancelada'
   WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND status = 'pendente' AND valor > 0;
  FOR v_com IN SELECT vendedor_id, valor FROM public.comissoes
                WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND status = 'pago' AND valor > 0 LOOP
    INSERT INTO public.comissoes(tenant_id, vendedor_id, venda_id, valor, status, paga)
    VALUES (p_tenant_id, v_com.vendedor_id, p_venda_id, -v_com.valor, 'pendente', false);
  END LOOP;

  -- P4: cupom volta a ficar disponível.
  PERFORM public.reverter_cupom_venda(p_venda_id, p_tenant_id);

  SELECT COALESCE(estorno_automatico, true) INTO v_estorno_auto FROM public.configuracoes_fidelidade
   WHERE tenant_id = p_tenant_id ORDER BY updated_at DESC NULLS LAST LIMIT 1;
  IF v_estorno_auto IS DISTINCT FROM false THEN
    SELECT COALESCE(SUM(pontos),0) INTO v_pontos_estornados FROM public.fidelidade_movimentos
     WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id;
    IF v_pontos_estornados > 0 AND v_venda.cliente_id IS NOT NULL THEN
      INSERT INTO public.fidelidade_movimentos(tenant_id, cliente_id, venda_id, pontos, descricao)
      VALUES (p_tenant_id, v_venda.cliente_id, p_venda_id, -v_pontos_estornados,
              'Estorno de pontos por cancelamento da venda');
    END IF;
  END IF;

  SELECT COALESCE(SUM(valor), 0) INTO v_receita_reconhecida FROM public.lancamentos_financeiros
   WHERE venda_id = p_venda_id AND tenant_id = p_tenant_id AND tipo = 'receita';
  IF v_receita_reconhecida > 0 THEN
    INSERT INTO public.lancamentos_financeiros(tenant_id, tipo, valor, descricao, categoria, data_pagamento, venda_id)
    VALUES (p_tenant_id, 'receita', -v_receita_reconhecida,
            'Estorno cancelamento Venda #' || p_venda_id::text, 'Vendas PDV', now(), p_venda_id);
  END IF;

  IF v_venda.cliente_id IS NOT NULL THEN
    SELECT COALESCE(SUM(total),0)::integer, COUNT(*), MAX(created_at)
      INTO v_total_ativo, v_count_ativo, v_ultima_compra
      FROM public.vendas WHERE cliente_id = v_venda.cliente_id AND tenant_id = p_tenant_id
       AND id <> p_venda_id AND status <> 'cancelada';
    UPDATE public.clientes SET total_compras = v_total_ativo, vendas_count = v_count_ativo,
           ticket_medio = CASE WHEN v_count_ativo > 0 THEN v_total_ativo / v_count_ativo ELSE 0 END,
           ultima_compra = v_ultima_compra, updated_at = now()
     WHERE id = v_venda.cliente_id AND tenant_id = p_tenant_id;
  END IF;

  UPDATE public.vendas SET status = 'cancelada', cancelada_em = COALESCE(cancelada_em, now())
   WHERE id = p_venda_id AND tenant_id = p_tenant_id;

  INSERT INTO public.vendas_cancelamentos(tenant_id, venda_id, motivo, usuario_id)
  VALUES (p_tenant_id, p_venda_id, v_motivo, auth.uid());

  RETURN jsonb_build_object('ok', true, 'venda_id', p_venda_id, 'fidelidade_estornada', v_estorno_auto);
END $fn$;
REVOKE ALL ON FUNCTION public.cancelar_venda_completo(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancelar_venda_completo(uuid, uuid, text) TO authenticated, service_role;

-- ---------- P7: produto ----------
CREATE UNIQUE INDEX IF NOT EXISTS produtos_tenant_sku_uidx
  ON public.produtos (tenant_id, lower(sku)) WHERE sku IS NOT NULL AND sku <> '';

DO $mig$
DECLARE
  v_def text;
  v_anchor text := '-- Produto: update ou insert';
  v_add text := $q$-- P7: perfil e validações
  PERFORM public.fn_exigir_papel(_tenant_id, ARRAY['admin','gerente']);
  IF NULLIF(btrim(_produto->>'nome'), '') IS NULL THEN
    RAISE EXCEPTION 'Nome do produto é obrigatório';
  END IF;
  IF COALESCE((_produto->>'preco_venda')::int, 0) <= 0 THEN
    RAISE EXCEPTION 'Preço de venda deve ser maior que zero';
  END IF;
  IF COALESCE((_produto->>'preco_custo')::int, 0) < 0 THEN
    RAISE EXCEPTION 'Preço de custo não pode ser negativo';
  END IF;
  IF NULLIF(btrim(_produto->>'sku'), '') IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.produtos
     WHERE tenant_id = _tenant_id AND lower(sku) = lower(btrim(_produto->>'sku'))
       AND id IS DISTINCT FROM _produto_id
  ) THEN
    RAISE EXCEPTION 'SKU já cadastrado em outro produto';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(_variantes) x WHERE COALESCE((x->>'estoque')::int, 0) < 0) THEN
    RAISE EXCEPTION 'Estoque não pode ser negativo';
  END IF;

  $q$;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO v_def FROM pg_proc p
   WHERE p.proname = 'salvar_produto' AND p.pronamespace = 'public'::regnamespace;
  IF v_def IS NULL OR position(v_anchor in v_def) = 0 THEN
    RAISE EXCEPTION 'salvar_produto: âncora não encontrada';
  END IF;
  EXECUTE replace(v_def, v_anchor, v_add || v_anchor);
END
$mig$;
