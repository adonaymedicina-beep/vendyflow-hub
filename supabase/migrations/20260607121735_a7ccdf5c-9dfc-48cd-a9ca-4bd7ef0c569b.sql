-- 1. ADICIONAR CAMPOS DE FINANCEIRO EM TENANT_MEMBERS SE NÃO EXISTIREM
ALTER TABLE public.tenant_members ADD COLUMN IF NOT EXISTS comissao_percentual decimal(5,2) DEFAULT 5.0;

-- 2. FUNÇÃO PARA GERAR COMISSÃO REAL BASEADA NO PERFIL DO VENDEDOR
CREATE OR REPLACE FUNCTION public.fn_processar_comissao_venda()
RETURNS TRIGGER AS $$
DECLARE
  _vendedor record;
  _valor_comissao integer;
BEGIN
  -- Buscar percentual do vendedor
  SELECT comissao_percentual INTO _vendedor FROM public.tenant_members 
  WHERE user_id = NEW.vendedor_id AND tenant_id = NEW.tenant_id LIMIT 1;

  -- Calcular (total da venda * percentual)
  _valor_comissao := (NEW.total * COALESCE(_vendedor.comissao_percentual, 5.0) / 100)::integer;

  IF _valor_comissao > 0 THEN
    INSERT INTO public.comissoes (tenant_id, vendedor_id, venda_id, valor, status)
    VALUES (NEW.tenant_id, NEW.vendedor_id, NEW.id, _valor_comissao, 'pendente');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Substituir a lógica anterior simples pelo cálculo dinâmico
DROP TRIGGER IF EXISTS tr_vendas_comissao_after_insert ON public.vendas;
CREATE TRIGGER tr_vendas_comissao_after_insert
AFTER INSERT ON public.vendas
FOR EACH ROW WHEN (NEW.status = 'finalizada')
EXECUTE FUNCTION public.fn_processar_comissao_venda();

-- 3. RPC PARA GERAR DRE CONSOLIDADO
CREATE OR REPLACE FUNCTION public.get_dre_consolidado(_tenant_id uuid, _inicio date, _fim date)
RETURNS jsonb AS $$
DECLARE
  _receita_bruta integer;
  _despesas_fixas integer;
  _custo_mercadoria integer;
  _impostos integer;
  _comissoes_total integer;
BEGIN
  -- Receita Bruta (Vendas pagas no período)
  SELECT COALESCE(SUM(total), 0) INTO _receita_bruta 
  FROM public.vendas 
  WHERE tenant_id = _tenant_id AND status = 'finalizada' 
  AND created_at::date BETWEEN _inicio AND _fim;

  -- Despesas Fixas (Lançamentos de despesa no período)
  SELECT COALESCE(SUM(valor), 0) INTO _despesas_fixas 
  FROM public.lancamentos_financeiros 
  WHERE tenant_id = _tenant_id AND tipo = 'despesa' AND categoria != 'Estoque'
  AND data_vencimento BETWEEN _inicio AND _fim;

  -- Custo de Mercadoria (Lançamentos categoria 'Estoque')
  SELECT COALESCE(SUM(valor), 0) INTO _custo_mercadoria 
  FROM public.lancamentos_financeiros 
  WHERE tenant_id = _tenant_id AND tipo = 'despesa' AND categoria = 'Estoque'
  AND data_vencimento BETWEEN _inicio AND _fim;

  -- Comissões (Geradas no período)
  SELECT COALESCE(SUM(valor), 0) INTO _comissoes_total 
  FROM public.comissoes 
  WHERE tenant_id = _tenant_id 
  AND created_at::date BETWEEN _inicio AND _fim;

  -- Impostos (Simulado 6% sobre receita se não houver categoria específica)
  _impostos := (_receita_bruta * 0.06)::integer;

  RETURN jsonb_build_object(
    'receita_bruta', _receita_bruta,
    'despesas_fixas', _despesas_fixas,
    'custo_mercadoria', _custo_mercadoria,
    'impostos', _impostos,
    'comissoes', _comissoes_total,
    'lucro_liquido', _receita_bruta - _despesas_fixas - _custo_mercadoria - _impostos - _comissoes_total
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 4. AUTOMAÇÃO DE CONTAS A RECEBER (Parcelamento)
CREATE OR REPLACE FUNCTION public.fn_gerar_contas_receber_venda()
RETURNS TRIGGER AS $$
DECLARE
  _pagamento record;
  _vencimento date;
BEGIN
  FOR _pagamento IN SELECT * FROM public.pagamentos_venda WHERE venda_id = NEW.id LOOP
    -- Se for crédito ou crediário, gera contas a receber
    IF _pagamento.forma_pagamento IN ('credito', 'crediario') THEN
      FOR i IN 1.._pagamento.parcelas LOOP
        _vencimento := (now() + (i || ' month')::interval)::date;
        
        -- Inserir na tabela de lançamentos como receita futura ou tabela específica de contas_receber
        -- Aqui usamos lancamentos_financeiros para simplificar o DRE
        INSERT INTO public.lancamentos_financeiros (
          tenant_id, tipo, valor, descricao, categoria, data_vencimento
        ) VALUES (
          NEW.tenant_id, 'receita', (_pagamento.valor / _pagamento.parcelas), 
          'Venda #' || NEW.id || ' - Parcela ' || i || '/' || _pagamento.parcelas,
          'Contas a Receber', _vencimento
        );
      END LOOP;
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER tr_vendas_financeiro_after_insert
AFTER INSERT ON public.vendas
FOR EACH ROW WHEN (NEW.status = 'finalizada')
EXECUTE FUNCTION public.fn_gerar_contas_receber_venda();
