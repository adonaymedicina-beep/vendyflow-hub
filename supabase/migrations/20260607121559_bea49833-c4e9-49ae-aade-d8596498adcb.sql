-- 1. FUNÇÃO PARA ATUALIZAR SALDO DE CRÉDITO AUTOMATICAMENTE
CREATE OR REPLACE FUNCTION public.fn_atualizar_saldo_credito()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO public.credito_cliente (tenant_id, cliente_id, saldo)
    VALUES (NEW.tenant_id, NEW.cliente_id, CASE WHEN NEW.tipo = 'entrada' THEN NEW.valor ELSE -NEW.valor END)
    ON CONFLICT (tenant_id, cliente_id) DO UPDATE
    SET saldo = public.credito_cliente.saldo + (CASE WHEN NEW.tipo = 'entrada' THEN NEW.valor ELSE -NEW.valor END),
        updated_at = now();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER tr_credito_movimentos_after_insert
AFTER INSERT ON public.credito_movimentos
FOR EACH ROW EXECUTE FUNCTION public.fn_atualizar_saldo_credito();

-- 2. GATILHO PARA GERAR PONTOS DE FIDELIDADE NA VENDA
CREATE OR REPLACE FUNCTION public.fn_processar_fidelidade_venda()
RETURNS TRIGGER AS $$
DECLARE
  _config record;
  _pontos integer;
BEGIN
  -- Buscar config ativa
  SELECT * INTO _config FROM public.fidelidade_config 
  WHERE tenant_id = NEW.tenant_id AND ativa = true LIMIT 1;

  IF FOUND AND NEW.cliente_id IS NOT NULL THEN
    _pontos := (NEW.total * _config.valor_por_real / 100)::integer; -- Converte centavos para real e aplica taxa
    
    IF _pontos > 0 THEN
      INSERT INTO public.fidelidade_movimentos (tenant_id, cliente_id, venda_id, pontos, descricao)
      VALUES (NEW.tenant_id, NEW.cliente_id, NEW.id, _pontos, 'Crédito gerado pela Venda #' || NEW.id);
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER tr_vendas_fidelidade_after_insert
AFTER INSERT ON public.vendas
FOR EACH ROW WHEN (NEW.status = 'finalizada')
EXECUTE FUNCTION public.fn_processar_fidelidade_venda();

-- 3. GATILHO PARA FILA DE AUTOMAÇÃO PÓS-VENDA
CREATE OR REPLACE FUNCTION public.fn_agendar_automacao_pos_venda()
RETURNS TRIGGER AS $$
BEGIN
  -- Simplesmente registra a intenção. Um job externo (Edge Function + Cron) processará isso.
  INSERT INTO public.audit_logs (tenant_id, actor_user_id, action, resource, resource_id, details)
  VALUES (
    NEW.tenant_id, 
    NEW.vendedor_id, 
    'automacao_pos_venda_pendente', 
    'vendas', 
    NEW.id::text, 
    jsonb_build_object('cliente_id', NEW.cliente_id, 'scheduled_for', now() + interval '2 hours')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER tr_vendas_automacao_after_insert
AFTER INSERT ON public.vendas
FOR EACH ROW WHEN (NEW.status = 'finalizada')
EXECUTE FUNCTION public.fn_agendar_automacao_pos_venda();

-- 4. RPC PARA RESGATAR CRÉDITO/PONTOS
CREATE OR REPLACE FUNCTION public.resgatar_beneficio(_tenant_id uuid, _cliente_id uuid, _tipo text, _valor integer)
RETURNS jsonb AS $$
DECLARE
  _saldo_atual integer;
BEGIN
  IF _tipo = 'credito' THEN
    SELECT saldo INTO _saldo_atual FROM public.credito_cliente WHERE tenant_id = _tenant_id AND cliente_id = _cliente_id;
    IF _saldo_atual < _valor THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Saldo de crédito insuficiente');
    END IF;
    
    INSERT INTO public.credito_movimentos (tenant_id, cliente_id, tipo, valor, motivo)
    VALUES (_tenant_id, _cliente_id, 'saida', _valor, 'Resgate no PDV');
    
  ELSIF _tipo = 'fidelidade' THEN
    -- Lógica de pontos (simplificada: 100 pontos = R$ 1,00)
    INSERT INTO public.fidelidade_movimentos (tenant_id, cliente_id, pontos, descricao)
    VALUES (_tenant_id, _cliente_id, -(_valor * 100), 'Resgate de pontos no PDV');
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
