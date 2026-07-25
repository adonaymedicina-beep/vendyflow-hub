
-- 1) Config table
CREATE TABLE IF NOT EXISTS public.configuracoes_crediario (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  multa_pct numeric(5,2) NOT NULL DEFAULT 2.00,
  juros_mensal_pct numeric(5,2) NOT NULL DEFAULT 1.00,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_configuracoes_crediario_tenant UNIQUE (tenant_id),
  CONSTRAINT chk_configuracoes_crediario_multa CHECK (multa_pct >= 0 AND multa_pct <= 100),
  CONSTRAINT chk_configuracoes_crediario_juros CHECK (juros_mensal_pct >= 0 AND juros_mensal_pct <= 100)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.configuracoes_crediario TO authenticated;
GRANT ALL ON public.configuracoes_crediario TO service_role;
ALTER TABLE public.configuracoes_crediario ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant manage credit config"
  ON public.configuracoes_crediario
  FOR ALL
  TO authenticated
  USING (tenant_id = my_tenant_id())
  WITH CHECK (tenant_id = my_tenant_id());

DROP TRIGGER IF EXISTS trg_configuracoes_crediario_updated ON public.configuracoes_crediario;
CREATE TRIGGER trg_configuracoes_crediario_updated
  BEFORE UPDATE ON public.configuracoes_crediario
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2) Audit columns on crediario_parcelas
ALTER TABLE public.crediario_parcelas
  ADD COLUMN IF NOT EXISTS dias_atraso integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS valor_multa numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS valor_juros numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS multa_pct_aplicada numeric(5,2),
  ADD COLUMN IF NOT EXISTS juros_mensal_pct_aplicado numeric(5,2),
  ADD COLUMN IF NOT EXISTS valor_pago numeric(10,2);

-- 3) Preview function
CREATE OR REPLACE FUNCTION public.calcular_acrescimo_parcela(_parcela_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _p record;
  _cfg record;
  _multa_pct numeric := 2.00;
  _juros_pct numeric := 1.00;
  _dias integer := 0;
  _valor_cents integer;
  _multa_cents integer := 0;
  _juros_cents integer := 0;
BEGIN
  SELECT * INTO _p FROM public.crediario_parcelas WHERE id = _parcela_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Parcela não encontrada'; END IF;
  PERFORM public.assert_tenant_member(_p.tenant_id);

  SELECT multa_pct, juros_mensal_pct INTO _cfg
    FROM public.configuracoes_crediario WHERE tenant_id = _p.tenant_id;
  IF FOUND THEN
    _multa_pct := _cfg.multa_pct;
    _juros_pct := _cfg.juros_mensal_pct;
  END IF;

  _valor_cents := _p.valor::integer;
  _dias := GREATEST(0, (CURRENT_DATE - _p.data_vencimento))::integer;

  IF _dias > 0 AND _p.status <> 'pago' AND _p.status <> 'cancelado' THEN
    _multa_cents := round(_valor_cents * _multa_pct / 100.0)::integer;
    _juros_cents := round(_valor_cents * _juros_pct / 100.0 * (_dias::numeric / 30.0))::integer;
  END IF;

  RETURN jsonb_build_object(
    'valor_face', _valor_cents,
    'dias_atraso', _dias,
    'multa_pct', _multa_pct,
    'juros_mensal_pct', _juros_pct,
    'valor_multa', _multa_cents,
    'valor_juros', _juros_cents,
    'acrescimo', _multa_cents + _juros_cents,
    'valor_total', _valor_cents + _multa_cents + _juros_cents
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.calcular_acrescimo_parcela(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.calcular_acrescimo_parcela(uuid) TO authenticated;

-- 4) Updated baixar_parcela_crediario
CREATE OR REPLACE FUNCTION public.baixar_parcela_crediario(
  _parcela_id uuid,
  _forma text,
  _sessao_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _parcela record;
  _cfg record;
  _multa_pct numeric := 2.00;
  _juros_pct numeric := 1.00;
  _dias integer := 0;
  _valor_face integer;
  _multa_cents integer := 0;
  _juros_cents integer := 0;
  _acrescimo integer := 0;
  _valor_total integer;
  _loja_id uuid;
  _sessao record;
  _formas_validas text[] := ARRAY['dinheiro','pix','debito','credito','credito_vista','transferencia'];
  _descricao_extra text := '';
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;

  IF _parcela_id IS NULL THEN
    RAISE EXCEPTION 'parcela_id é obrigatório';
  END IF;

  IF _forma IS NULL OR NOT (_forma = ANY(_formas_validas)) THEN
    RAISE EXCEPTION 'Forma de pagamento inválida: %', _forma;
  END IF;

  SELECT * INTO _parcela
    FROM public.crediario_parcelas
   WHERE id = _parcela_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Parcela não encontrada';
  END IF;

  PERFORM public.assert_tenant_member(_parcela.tenant_id);

  IF _parcela.status = 'pago' THEN
    RAISE EXCEPTION 'Parcela já está paga';
  END IF;
  IF _parcela.status = 'cancelado' THEN
    RAISE EXCEPTION 'Parcela cancelada não pode ser baixada';
  END IF;

  _valor_face := _parcela.valor::integer;
  IF _valor_face <= 0 THEN
    RAISE EXCEPTION 'Valor da parcela inválido';
  END IF;

  -- Config de multa/juros por tenant (default: 2% multa, 1% juros a.m.)
  SELECT multa_pct, juros_mensal_pct INTO _cfg
    FROM public.configuracoes_crediario WHERE tenant_id = _parcela.tenant_id;
  IF FOUND THEN
    _multa_pct := _cfg.multa_pct;
    _juros_pct := _cfg.juros_mensal_pct;
  END IF;

  _dias := GREATEST(0, (CURRENT_DATE - _parcela.data_vencimento))::integer;
  IF _dias > 0 THEN
    _multa_cents := round(_valor_face * _multa_pct / 100.0)::integer;
    _juros_cents := round(_valor_face * _juros_pct / 100.0 * (_dias::numeric / 30.0))::integer;
    _acrescimo := _multa_cents + _juros_cents;
    _descricao_extra := ' (atraso ' || _dias || 'd; multa ' || _multa_cents ||
                        'c; juros ' || _juros_cents || 'c)';
  END IF;
  _valor_total := _valor_face + _acrescimo;

  IF _parcela.venda_id IS NOT NULL THEN
    SELECT loja_id INTO _loja_id
      FROM public.vendas
     WHERE id = _parcela.venda_id AND tenant_id = _parcela.tenant_id;
  END IF;

  UPDATE public.crediario_parcelas
     SET status = 'pago',
         data_pagamento = now(),
         dias_atraso = _dias,
         valor_multa = _multa_cents,
         valor_juros = _juros_cents,
         multa_pct_aplicada = _multa_pct,
         juros_mensal_pct_aplicado = _juros_pct,
         valor_pago = _valor_total,
         updated_at = now()
   WHERE id = _parcela_id;

  INSERT INTO public.lancamentos_financeiros(
    tenant_id, tipo, valor, descricao, categoria,
    data_pagamento, venda_id, loja_id, status, metodo_pagamento
  ) VALUES (
    _parcela.tenant_id, 'receita', _valor_total,
    'Recebimento crediário - Parcela ' || _parcela.numero_parcela ||
      CASE WHEN _parcela.venda_id IS NOT NULL
           THEN ' - Venda #' || upper(right(_parcela.venda_id::text, 8))
           ELSE '' END || _descricao_extra,
    'Crediário',
    now(), _parcela.venda_id, _loja_id, 'pago', _forma
  );

  IF _forma = 'dinheiro' AND _sessao_id IS NOT NULL THEN
    SELECT * INTO _sessao
      FROM public.caixa_sessoes
     WHERE id = _sessao_id
       AND tenant_id = _parcela.tenant_id
       AND status = 'aberto'
     FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Sessão de caixa inválida ou fechada';
    END IF;

    INSERT INTO public.caixa_movimentacoes(
      tenant_id, loja_id, sessao_id, tipo, valor, descricao
    ) VALUES (
      _parcela.tenant_id, _sessao.loja_id, _sessao.id, 'entrada', _valor_total,
      'Recebimento crediário - Parcela ' || _parcela.numero_parcela ||
        CASE WHEN _parcela.venda_id IS NOT NULL
             THEN ' - Venda #' || upper(right(_parcela.venda_id::text, 8))
             ELSE '' END || _descricao_extra
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'parcela_id', _parcela_id,
    'valor_face', _valor_face,
    'dias_atraso', _dias,
    'multa_pct', _multa_pct,
    'juros_mensal_pct', _juros_pct,
    'valor_multa', _multa_cents,
    'valor_juros', _juros_cents,
    'acrescimo', _acrescimo,
    'valor', _valor_total,
    'forma', _forma
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.baixar_parcela_crediario(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.baixar_parcela_crediario(uuid, text, uuid) TO authenticated;
