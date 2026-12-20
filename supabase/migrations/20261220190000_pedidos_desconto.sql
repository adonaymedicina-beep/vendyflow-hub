-- Pedido de desconto: quem passa do limite do cargo pede aprovação; gerente/dona aprova em um toque.
CREATE TABLE IF NOT EXISTS public.pedidos_desconto (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  solicitante_id uuid NOT NULL,
  solicitante_nome text,
  percentual numeric NOT NULL CHECK (percentual > 0 AND percentual <= 100),
  descricao text,
  valor_venda integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovado','recusado','usado')),
  decidido_por uuid,
  decidido_em timestamptz,
  expira_em timestamptz NOT NULL DEFAULT now() + interval '30 minutes',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pedidos_desconto_tenant ON public.pedidos_desconto(tenant_id, status, created_at DESC);
ALTER TABLE public.pedidos_desconto ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pedidos_desconto_select ON public.pedidos_desconto;
CREATE POLICY pedidos_desconto_select ON public.pedidos_desconto FOR SELECT TO authenticated
  USING (tenant_id = public.my_tenant_id());

CREATE OR REPLACE FUNCTION public.pedir_desconto(_tenant uuid, _percentual numeric, _descricao text, _valor integer) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid; v_nome text;
BEGIN
  PERFORM public.assert_tenant_member(_tenant);
  SELECT nome INTO v_nome FROM public.tenant_members WHERE user_id = auth.uid() AND tenant_id = _tenant AND ativo LIMIT 1;
  INSERT INTO public.pedidos_desconto(tenant_id, solicitante_id, solicitante_nome, percentual, descricao, valor_venda)
  VALUES (_tenant, auth.uid(), v_nome, least(greatest(_percentual,0.01),100), left(_descricao,200), greatest(coalesce(_valor,0),0))
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.decidir_desconto(_id uuid, _aprovar boolean) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record; v_role text; v_teto numeric;
BEGIN
  SELECT * INTO p FROM public.pedidos_desconto WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedido não encontrado'; END IF;
  PERFORM public.assert_tenant_member(p.tenant_id);
  SELECT role INTO v_role FROM public.tenant_members WHERE user_id = auth.uid() AND tenant_id = p.tenant_id AND ativo LIMIT 1;
  IF v_role NOT IN ('admin','gerente') THEN RAISE EXCEPTION 'Só a gerente ou a dona decidem pedidos de desconto'; END IF;
  IF p.status <> 'pendente' THEN RAISE EXCEPTION 'Este pedido já foi decidido'; END IF;
  IF _aprovar THEN
    SELECT desconto_max_percentual INTO v_teto FROM public.role_discount_limits WHERE tenant_id = p.tenant_id AND role = v_role;
    IF v_role <> 'admin' AND coalesce(v_teto, 0) < p.percentual THEN
      RAISE EXCEPTION 'Este desconto passa do seu limite (%%%): peça à dona', coalesce(v_teto,0);
    END IF;
  END IF;
  UPDATE public.pedidos_desconto SET status = CASE WHEN _aprovar THEN 'aprovado' ELSE 'recusado' END, decidido_por = auth.uid(), decidido_em = now() WHERE id = _id;
  RETURN CASE WHEN _aprovar THEN 'aprovado' ELSE 'recusado' END;
END $$;

-- Consome uma aprovação válida (do próprio solicitante, ainda não usada, cobrindo o % pedido).
CREATE OR REPLACE FUNCTION public.fn_consumir_pedido_desconto(_tenant uuid, _pedido uuid, _pct numeric) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _pedido IS NULL THEN RETURN false; END IF;
  UPDATE public.pedidos_desconto SET status = 'usado'
   WHERE id = _pedido AND tenant_id = _tenant AND status = 'aprovado' AND solicitante_id = auth.uid()
     AND expira_em > now() AND percentual + 0.0001 >= _pct;
  RETURN FOUND;
END $$;

REVOKE EXECUTE ON FUNCTION public.pedir_desconto(uuid,numeric,text,integer), public.decidir_desconto(uuid,boolean), public.fn_consumir_pedido_desconto(uuid,uuid,numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pedir_desconto(uuid,numeric,text,integer), public.decidir_desconto(uuid,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_consumir_pedido_desconto(uuid,uuid,numeric) TO authenticated;

-- finalizar_venda: aceita pedido_desconto_id aprovado para passar do teto do cargo.
DO $$
DECLARE d text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='finalizar_venda';
  IF position('fn_consumir_pedido_desconto' in d) = 0 THEN
    d := replace(d, 'IF _desc_manual_pct > _desc_teto_pct + 0.0001 THEN',
      'IF _desc_manual_pct > _desc_teto_pct + 0.0001 AND NOT public.fn_consumir_pedido_desconto(_tenant_id, nullif(_payload->>''pedido_desconto_id'','''')::uuid, _desc_manual_pct) THEN');
    EXECUTE d;
  END IF;
END $$;
