
-- =====================================================
-- 1) configuracoes_fidelidade — add tenant_id
-- =====================================================
ALTER TABLE public.configuracoes_fidelidade
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE;

UPDATE public.configuracoes_fidelidade cf
SET tenant_id = l.tenant_id
FROM public.lojas l
WHERE cf.loja_id = l.id AND cf.tenant_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_configuracoes_fidelidade_tenant ON public.configuracoes_fidelidade(tenant_id);

DROP POLICY IF EXISTS "Tenant manage loyalty config" ON public.configuracoes_fidelidade;
CREATE POLICY "Tenant manage loyalty config" ON public.configuracoes_fidelidade
  FOR ALL TO authenticated
  USING (
    tenant_id = public.my_tenant_id()
    OR (tenant_id IS NULL AND loja_id IN (SELECT id FROM public.lojas WHERE tenant_id = public.my_tenant_id()))
  )
  WITH CHECK (
    tenant_id = public.my_tenant_id()
    OR (tenant_id IS NULL AND loja_id IN (SELECT id FROM public.lojas WHERE tenant_id = public.my_tenant_id()))
  );

-- =====================================================
-- 2) niveis_fidelidade — add tenant_id and scope policy
-- =====================================================
ALTER TABLE public.niveis_fidelidade
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_niveis_fidelidade_tenant ON public.niveis_fidelidade(tenant_id);

DROP POLICY IF EXISTS "Allow authenticated read levels" ON public.niveis_fidelidade;

CREATE POLICY niveis_fidelidade_tenant_read ON public.niveis_fidelidade
  FOR SELECT TO authenticated
  USING (tenant_id IS NULL OR tenant_id = public.my_tenant_id());

CREATE POLICY niveis_fidelidade_tenant_write ON public.niveis_fidelidade
  FOR ALL TO authenticated
  USING (tenant_id = public.my_tenant_id())
  WITH CHECK (tenant_id = public.my_tenant_id());

-- =====================================================
-- 3) configuracoes_zapi — revoke sensitive columns from clients
-- =====================================================
REVOKE SELECT (token, client_token, webhook_secret) ON public.configuracoes_zapi FROM authenticated;
REVOKE SELECT (token, client_token, webhook_secret) ON public.configuracoes_zapi FROM anon;

-- =====================================================
-- 4) tenants — revoke sensitive columns from clients
-- =====================================================
REVOKE SELECT (
  zapi_token, zapi_token_encrypted, zapi_client_token_encrypted,
  abacatepay_customer_id, abacatepay_subscription_id, stripe_customer_id,
  stripe_subscription_id, contract_ip, contract_user_agent
) ON public.tenants FROM authenticated;
REVOKE SELECT (
  zapi_token, zapi_token_encrypted, zapi_client_token_encrypted,
  abacatepay_customer_id, abacatepay_subscription_id, stripe_customer_id,
  stripe_subscription_id, contract_ip, contract_user_agent
) ON public.tenants FROM anon;

-- =====================================================
-- 5) csat_tokens — replace open anon policy with RPCs
-- =====================================================
DROP POLICY IF EXISTS "Público lê token válido" ON public.csat_tokens;
DROP POLICY IF EXISTS "Público insere resposta de token válido" ON public.csat_respostas;

CREATE OR REPLACE FUNCTION public.get_csat_by_token(p_token text)
RETURNS TABLE (
  id uuid, tenant_id uuid, loja_id uuid, cliente_id uuid,
  atendente_id uuid, contexto text, expira_em timestamptz, respondido boolean
)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT id, tenant_id, loja_id, cliente_id, atendente_id, contexto, expira_em, respondido
  FROM public.csat_tokens
  WHERE token = p_token AND expira_em > now() AND respondido = false
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.get_csat_by_token(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.responder_csat(p_token text, p_nota integer, p_comentario text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_row public.csat_tokens%ROWTYPE;
BEGIN
  IF p_nota < 1 OR p_nota > 5 THEN RAISE EXCEPTION 'Nota inválida'; END IF;
  SELECT * INTO v_row FROM public.csat_tokens
    WHERE token = p_token AND expira_em > now() AND respondido = false LIMIT 1;
  IF NOT FOUND THEN RETURN false; END IF;

  INSERT INTO public.csat_respostas (tenant_id, token_id, loja_id, cliente_id, atendente_id, nota, comentario)
  VALUES (v_row.tenant_id, v_row.id, v_row.loja_id, v_row.cliente_id, v_row.atendente_id, p_nota, NULLIF(p_comentario, ''));

  UPDATE public.csat_tokens SET respondido = true WHERE id = v_row.id;
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.responder_csat(text, integer, text) TO anon, authenticated;

-- =====================================================
-- 6) nps_respostas — replace open anon policies with RPCs
-- =====================================================
DROP POLICY IF EXISTS "Anon le nps pendente por token" ON public.nps_respostas;
DROP POLICY IF EXISTS "Anon responde nps pendente" ON public.nps_respostas;

CREATE OR REPLACE FUNCTION public.get_nps_by_token(p_token uuid)
RETURNS TABLE (
  id uuid, tenant_id uuid, cliente_id uuid, venda_id uuid, respondido_em timestamptz
)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT id, tenant_id, cliente_id, venda_id, respondido_em
  FROM public.nps_respostas
  WHERE token = p_token
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.get_nps_by_token(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.responder_nps(p_token uuid, p_nota integer, p_comentario text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_sent text;
BEGIN
  IF p_nota < 0 OR p_nota > 10 THEN RAISE EXCEPTION 'Nota inválida'; END IF;
  v_sent := CASE WHEN p_nota <= 6 THEN 'detrator' WHEN p_nota <= 8 THEN 'neutro' ELSE 'promotor' END;
  UPDATE public.nps_respostas
    SET nota = p_nota,
        comentario = NULLIF(p_comentario, ''),
        sentimento = v_sent,
        respondido_em = now()
    WHERE token = p_token AND respondido_em IS NULL;
  RETURN FOUND;
END;
$$;
GRANT EXECUTE ON FUNCTION public.responder_nps(uuid, integer, text) TO anon, authenticated;

-- =====================================================
-- 7) tenant-assets bucket — add DELETE policy
-- =====================================================
DROP POLICY IF EXISTS tenant_assets_delete ON storage.objects;
CREATE POLICY tenant_assets_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'tenant-assets'
    AND EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.user_id = auth.uid()
        AND tm.tenant_id::text = (storage.foldername(objects.name))[2]
    )
  );
