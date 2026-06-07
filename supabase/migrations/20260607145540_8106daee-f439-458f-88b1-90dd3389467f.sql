CREATE OR REPLACE FUNCTION public.cancelar_venda_completo(p_venda_id UUID)
RETURNS VOID AS $$
DECLARE
    v_venda RECORD;
    v_item RECORD;
BEGIN
    -- 1. Obter dados da venda
    SELECT * INTO v_venda FROM public.vendas WHERE id = p_venda_id;
    
    IF v_venda.status = 'cancelada' THEN
        RETURN;
    END IF;

    -- 2. Reverter Estoque
    FOR v_item IN SELECT * FROM public.itens_venda WHERE venda_id = p_venda_id LOOP
        UPDATE public.produto_variantes 
        SET estoque = estoque + v_item.quantidade 
        WHERE id = v_item.variante_id;
    END LOOP;

    -- 3. Reverter Caixa
    UPDATE public.lancamentos_financeiros 
    SET status = 'cancelado', updated_at = now()
    WHERE venda_id = p_venda_id;

    -- 4. Reverter Comissões
    UPDATE public.comissoes 
    SET status = 'cancelada' 
    WHERE venda_id = p_venda_id AND (paga IS NULL OR NOT paga);

    -- 5. Reverter Metas
    UPDATE public.metas_lo_ja 
    SET valor_realizado = valor_realizado - v_venda.total
    WHERE loja_id = v_venda.loja_id 
    AND mes = EXTRACT(MONTH FROM v_venda.created_at)
    AND ano = EXTRACT(YEAR FROM v_venda.created_at);

    UPDATE public.metas_vendedores 
    SET valor_realizado = valor_realizado - v_venda.total
    WHERE vendedor_id = v_venda.vendedor_id 
    AND mes = EXTRACT(MONTH FROM v_venda.created_at)
    AND ano = EXTRACT(YEAR FROM v_venda.created_at);

    -- 6. Reverter Fidelidade
    UPDATE public.clientes 
    SET fidelidade_saldo = fidelidade_saldo - (
        SELECT COALESCE(SUM(valor), 0) 
        FROM public.extrato_fidelidade 
        WHERE venda_id = p_venda_id AND tipo = 'credito'
    ) + (
        SELECT COALESCE(SUM(valor), 0) 
        FROM public.extrato_fidelidade 
        WHERE venda_id = p_venda_id AND tipo = 'debito'
    )
    WHERE id = v_venda.cliente_id;

    -- 7. Cancelar Parcelas de Crediário
    UPDATE public.parcelas_crediario 
    SET status = 'cancelado' 
    WHERE venda_id = p_venda_id AND status = 'pendente';

    -- 8. Atualizar Status da Venda
    UPDATE public.vendas SET status = 'cancelada', updated_at = now() WHERE id = p_venda_id;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
