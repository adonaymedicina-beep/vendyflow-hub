-- Auditoria funcional: transferir_estoque aceitava quantidade <= 0, acima do estoque e mesma loja.
CREATE OR REPLACE FUNCTION public.transferir_estoque(_tenant_id uuid, _variante_id uuid, _origem_loja_id uuid, _destino_loja_id uuid, _quantidade integer, _usuario_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _estoque integer;
BEGIN
  PERFORM public.assert_tenant_member(_tenant_id);
  PERFORM public.fn_require_feature(_tenant_id,'multi_loja');
  IF _quantidade IS NULL OR _quantidade <= 0 THEN
    RAISE EXCEPTION 'Quantidade da transferência deve ser maior que zero';
  END IF;
  IF _origem_loja_id = _destino_loja_id THEN
    RAISE EXCEPTION 'Loja de origem e destino devem ser diferentes';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.lojas WHERE id=_origem_loja_id AND tenant_id=_tenant_id) OR
     NOT EXISTS (SELECT 1 FROM public.lojas WHERE id=_destino_loja_id AND tenant_id=_tenant_id) THEN
    RAISE EXCEPTION 'Loja origem/destino não pertence ao tenant';
  END IF;
  SELECT estoque INTO _estoque FROM public.produto_variantes
   WHERE id=_variante_id AND tenant_id=_tenant_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Variante não encontrada ou não pertence ao tenant';
  END IF;
  IF COALESCE(_estoque,0) < _quantidade THEN
    RAISE EXCEPTION 'Estoque insuficiente para transferir (disponível: %, solicitado: %)', COALESCE(_estoque,0), _quantidade;
  END IF;
  INSERT INTO public.movimentacoes_estoque(tenant_id,loja_id,variante_id,tipo,quantidade,motivo)
    VALUES (_tenant_id,_origem_loja_id,_variante_id,'saida',_quantidade,'Transferência para Loja '||_destino_loja_id);
  INSERT INTO public.movimentacoes_estoque(tenant_id,loja_id,variante_id,tipo,quantidade,motivo)
    VALUES (_tenant_id,_destino_loja_id,_variante_id,'entrada',_quantidade,'Recebido da Loja '||_origem_loja_id);
  INSERT INTO public.audit_logs(tenant_id,actor_user_id,action,resource,details)
    VALUES (_tenant_id,auth.uid(),'transferencia_estoque','produtos',
      jsonb_build_object('variante_id',_variante_id,'origem',_origem_loja_id,'destino',_destino_loja_id,'qtd',_quantidade));
  RETURN jsonb_build_object('ok',true);
END;
$function$;
