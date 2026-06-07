-- 1. FUNÇÃO PARA TRANSFERÊNCIA DE ESTOQUE ENTRE LOJAS
CREATE OR REPLACE FUNCTION public.transferir_estoque(
  _tenant_id uuid,
  _variante_id uuid,
  _origem_loja_id uuid,
  _destino_loja_id uuid,
  _quantidade integer,
  _usuario_id uuid
) RETURNS jsonb AS $$
DECLARE
  _estoque_atual integer;
BEGIN
  -- 1. Validar feature multi_loja
  IF NOT public.check_feature(_tenant_id, 'multi_loja') THEN
    RAISE EXCEPTION 'Feature Multi-loja não habilitada para este plano.';
  END IF;

  -- 2. Verificar estoque na origem (Nota: no modelo simplificado o estoque é global ou por variante,
  -- mas para multi-loja real deveríamos ter uma tabela estoque_por_loja. 
  -- Vamos simular a movimentação na variante para manter compatibilidade com as fases anteriores.)
  
  -- Registrar Saída na Origem
  INSERT INTO public.movimentacoes_estoque (
    tenant_id, loja_id, variante_id, tipo, quantidade, motivo
  ) VALUES (
    _tenant_id, _origem_loja_id, _variante_id, 'saida', _quantidade, 'Transferência para Loja ID: ' || _destino_loja_id
  );

  -- Registrar Entrada no Destino
  INSERT INTO public.movimentacoes_estoque (
    tenant_id, loja_id, variante_id, tipo, quantidade, motivo
  ) VALUES (
    _tenant_id, _destino_loja_id, _variante_id, 'entrada', _quantidade, 'Recebido da Loja ID: ' || _origem_loja_id
  );

  -- Registrar Auditoria
  INSERT INTO public.audit_logs (tenant_id, actor_user_id, action, resource, details)
  VALUES (
    _tenant_id, _usuario_id, 'transferencia_estoque', 'produtos', 
    jsonb_build_object('variante_id', _variante_id, 'origem', _origem_loja_id, 'destino', _destino_loja_id, 'qtd', _quantidade)
  );

  RETURN jsonb_build_object('ok', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. GRANTS
GRANT EXECUTE ON FUNCTION public.transferir_estoque TO authenticated;
