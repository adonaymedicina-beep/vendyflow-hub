
-- 1) Track token usage per message
ALTER TABLE public.lubot_mensagens
  ADD COLUMN IF NOT EXISTS tokens_in integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tokens_out integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS custo_brl numeric(10,6) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS modelo text;

-- 2) Per-store monthly quota / blocking
CREATE TABLE IF NOT EXISTS public.loja_cotas_ia (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  loja_id uuid NOT NULL REFERENCES public.lojas(id) ON DELETE CASCADE,
  mes_ref date NOT NULL DEFAULT date_trunc('month', now())::date,
  cota_mensagens integer NOT NULL DEFAULT 3000,
  cota_custo_brl numeric(10,2) NOT NULL DEFAULT 50.00,
  consumido_mensagens integer NOT NULL DEFAULT 0,
  consumido_tokens_in bigint NOT NULL DEFAULT 0,
  consumido_tokens_out bigint NOT NULL DEFAULT 0,
  consumido_custo_brl numeric(10,4) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'ativa', -- ativa | aviso_80 | aviso_95 | bloqueada | pausada_manual
  bloqueada_em timestamptz,
  motivo_bloqueio text,
  alerta_80_enviado boolean NOT NULL DEFAULT false,
  alerta_95_enviado boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(loja_id, mes_ref)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.loja_cotas_ia TO authenticated;
GRANT ALL ON public.loja_cotas_ia TO service_role;

ALTER TABLE public.loja_cotas_ia ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view their store quotas"
  ON public.loja_cotas_ia FOR SELECT
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tm.tenant_id FROM public.tenant_members tm WHERE tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Tenant members can update their store quotas"
  ON public.loja_cotas_ia FOR UPDATE
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tm.tenant_id FROM public.tenant_members tm WHERE tm.user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_loja_cotas_ia_loja_mes ON public.loja_cotas_ia(loja_id, mes_ref);
CREATE INDEX IF NOT EXISTS idx_loja_cotas_ia_status ON public.loja_cotas_ia(status) WHERE status != 'ativa';

CREATE OR REPLACE FUNCTION public.update_loja_cotas_ia_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_loja_cotas_ia_updated ON public.loja_cotas_ia;
CREATE TRIGGER trg_loja_cotas_ia_updated
  BEFORE UPDATE ON public.loja_cotas_ia
  FOR EACH ROW EXECUTE FUNCTION public.update_loja_cotas_ia_updated_at();

-- 3) RPC: get or create current month quota row
CREATE OR REPLACE FUNCTION public.get_or_create_cota_ia(_loja_id uuid)
RETURNS public.loja_cotas_ia
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _tenant uuid;
  _mes date := date_trunc('month', now())::date;
  _row public.loja_cotas_ia;
BEGIN
  SELECT tenant_id INTO _tenant FROM public.lojas WHERE id = _loja_id;
  IF _tenant IS NULL THEN RAISE EXCEPTION 'Loja não encontrada'; END IF;

  SELECT * INTO _row FROM public.loja_cotas_ia
   WHERE loja_id = _loja_id AND mes_ref = _mes;

  IF _row.id IS NULL THEN
    INSERT INTO public.loja_cotas_ia (tenant_id, loja_id, mes_ref)
    VALUES (_tenant, _loja_id, _mes)
    RETURNING * INTO _row;
  END IF;

  RETURN _row;
END;
$$;

-- 4) RPC: register message consumption + check block
CREATE OR REPLACE FUNCTION public.registrar_consumo_ia(
  _loja_id uuid,
  _tokens_in integer,
  _tokens_out integer,
  _custo_brl numeric
)
RETURNS public.loja_cotas_ia
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _row public.loja_cotas_ia;
  _pct_msgs numeric;
  _pct_custo numeric;
BEGIN
  _row := public.get_or_create_cota_ia(_loja_id);

  UPDATE public.loja_cotas_ia SET
    consumido_mensagens = consumido_mensagens + 1,
    consumido_tokens_in = consumido_tokens_in + _tokens_in,
    consumido_tokens_out = consumido_tokens_out + _tokens_out,
    consumido_custo_brl = consumido_custo_brl + _custo_brl
  WHERE id = _row.id
  RETURNING * INTO _row;

  _pct_msgs := CASE WHEN _row.cota_mensagens > 0
                    THEN _row.consumido_mensagens::numeric / _row.cota_mensagens ELSE 0 END;
  _pct_custo := CASE WHEN _row.cota_custo_brl > 0
                     THEN _row.consumido_custo_brl / _row.cota_custo_brl ELSE 0 END;

  IF _row.status = 'pausada_manual' THEN
    RETURN _row;
  END IF;

  IF (_pct_msgs >= 1 OR _pct_custo >= 1) AND _row.status != 'bloqueada' THEN
    UPDATE public.loja_cotas_ia SET
      status = 'bloqueada',
      bloqueada_em = now(),
      motivo_bloqueio = 'Cota mensal esgotada'
    WHERE id = _row.id RETURNING * INTO _row;
  ELSIF (_pct_msgs >= 0.95 OR _pct_custo >= 0.95) AND NOT _row.alerta_95_enviado THEN
    UPDATE public.loja_cotas_ia SET status = 'aviso_95', alerta_95_enviado = true
    WHERE id = _row.id RETURNING * INTO _row;
  ELSIF (_pct_msgs >= 0.80 OR _pct_custo >= 0.80) AND NOT _row.alerta_80_enviado THEN
    UPDATE public.loja_cotas_ia SET status = 'aviso_80', alerta_80_enviado = true
    WHERE id = _row.id RETURNING * INTO _row;
  END IF;

  RETURN _row;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_or_create_cota_ia(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.registrar_consumo_ia(uuid, integer, integer, numeric) TO authenticated, service_role;
