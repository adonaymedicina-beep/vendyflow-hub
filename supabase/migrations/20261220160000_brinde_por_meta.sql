-- Brinde por meta: cadastro (metas_brindes), concessões (sem duplicar) e RPC.
CREATE TABLE IF NOT EXISTS public.metas_brindes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  descricao text NOT NULL,
  valor_minimo integer NOT NULL CHECK (valor_minimo > 0),
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.metas_brindes ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='metas_brindes' AND policyname='tenant_metas_brindes') THEN
    CREATE POLICY tenant_metas_brindes ON public.metas_brindes FOR ALL
      USING (tenant_id = public.my_tenant_id()) WITH CHECK (tenant_id = public.my_tenant_id());
  END IF;
END $$;
ALTER TABLE public.metas_brindes ADD COLUMN IF NOT EXISTS custo integer NOT NULL DEFAULT 0 CHECK (custo >= 0);

CREATE TABLE IF NOT EXISTS public.brindes_concedidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  venda_id uuid NOT NULL REFERENCES public.vendas(id) ON DELETE CASCADE,
  brinde_id uuid REFERENCES public.metas_brindes(id) ON DELETE SET NULL,
  cliente_id uuid,
  descricao text NOT NULL,
  valor_minimo integer NOT NULL,
  custo integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (venda_id, brinde_id)
);
CREATE INDEX IF NOT EXISTS idx_brindes_concedidos_tenant ON public.brindes_concedidos (tenant_id, created_at DESC);
ALTER TABLE public.brindes_concedidos ENABLE ROW LEVEL SECURITY;
CREATE POLICY brindes_concedidos_select ON public.brindes_concedidos FOR SELECT
  USING (tenant_id = public.my_tenant_id());

-- Concede o brinde escolhido para uma venda. Idempotente: não duplica.
CREATE OR REPLACE FUNCTION public.conceder_brinde(_tenant uuid, _venda uuid, _brinde uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v record; b record; n int;
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  SELECT id, total, status, cliente_id INTO v FROM public.vendas WHERE id = _venda AND tenant_id = _tenant;
  IF NOT FOUND THEN RAISE EXCEPTION 'Venda não encontrada'; END IF;
  IF v.status = 'cancelada' THEN RAISE EXCEPTION 'Venda cancelada não gera brinde'; END IF;
  SELECT id, descricao, valor_minimo, custo INTO b FROM public.metas_brindes WHERE id = _brinde AND tenant_id = _tenant AND ativo;
  IF NOT FOUND THEN RAISE EXCEPTION 'Brinde indisponível'; END IF;
  IF v.total < b.valor_minimo THEN RAISE EXCEPTION 'Compra abaixo do valor mínimo do brinde'; END IF;
  INSERT INTO public.brindes_concedidos (tenant_id, venda_id, brinde_id, cliente_id, descricao, valor_minimo, custo)
  VALUES (_tenant, _venda, b.id, v.cliente_id, b.descricao, b.valor_minimo, b.custo)
  ON CONFLICT (venda_id, brinde_id) DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN jsonb_build_object('concedido', n > 0, 'descricao', b.descricao);
END $$;
REVOKE EXECUTE ON FUNCTION public.conceder_brinde(uuid, uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.conceder_brinde(uuid, uuid, uuid) TO authenticated;
