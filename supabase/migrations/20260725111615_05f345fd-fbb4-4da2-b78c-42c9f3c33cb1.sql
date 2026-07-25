
ALTER TABLE public.caixa_movimentacoes
  DROP CONSTRAINT IF EXISTS caixa_movimentacoes_tipo_check;
ALTER TABLE public.caixa_movimentacoes
  ADD CONSTRAINT caixa_movimentacoes_tipo_check
  CHECK (tipo = ANY (ARRAY[
    'entrada'::text, 'saida'::text, 'sangria'::text, 'suprimento'::text,
    'venda'::text, 'venda_dinheiro'::text, 'venda_eletronica'::text,
    'despesa'::text, 'estorno_cancelamento'::text
  ]));

CREATE OR REPLACE FUNCTION public.fechar_caixa(
  _sessao_id uuid,
  _valor_declarado integer
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sessao   public.caixa_sessoes%ROWTYPE;
  v_entradas integer := 0;
  v_saidas   integer := 0;
  v_esperado integer := 0;
  v_diff     integer := 0;
BEGIN
  IF _sessao_id IS NULL THEN
    RAISE EXCEPTION 'sessao_id obrigatorio' USING ERRCODE = '22023';
  END IF;
  IF _valor_declarado IS NULL OR _valor_declarado < 0 THEN
    RAISE EXCEPTION 'valor_declarado invalido' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_sessao
  FROM public.caixa_sessoes
  WHERE id = _sessao_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'sessao nao encontrada' USING ERRCODE = 'P0002';
  END IF;

  PERFORM public.assert_tenant_member(v_sessao.tenant_id);

  IF v_sessao.status = 'fechado' THEN
    RAISE EXCEPTION 'sessao ja esta fechada' USING ERRCODE = '22023';
  END IF;

  -- Apenas DINHEIRO FÍSICO entra no esperado da gaveta.
  -- venda_eletronica (pix/débito/crédito) NÃO conta aqui.
  -- O valor gravado em 'venda_dinheiro' já é _valor (líquido do troco),
  -- portanto o troco já está implicitamente abatido do dinheiro em caixa.
  SELECT
    COALESCE(SUM(CASE WHEN tipo IN ('suprimento','entrada','venda_dinheiro') THEN valor ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN tipo IN ('sangria','saida','despesa') THEN valor ELSE 0 END), 0)
  INTO v_entradas, v_saidas
  FROM public.caixa_movimentacoes
  WHERE sessao_id = _sessao_id;

  v_esperado := COALESCE(v_sessao.saldo_inicial, 0) + v_entradas - v_saidas;
  v_diff := _valor_declarado - v_esperado;

  UPDATE public.caixa_sessoes
  SET status          = 'fechado',
      fechado_em      = now(),
      saldo_final     = v_esperado,
      saldo_declarado = _valor_declarado,
      diferenca       = v_diff
  WHERE id = _sessao_id;

  RETURN jsonb_build_object(
    'sessao_id', _sessao_id,
    'saldo_esperado', v_esperado,
    'saldo_declarado', _valor_declarado,
    'diferenca', v_diff
  );
END;
$$;

REVOKE ALL ON FUNCTION public.fechar_caixa(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fechar_caixa(uuid, integer) TO authenticated;
