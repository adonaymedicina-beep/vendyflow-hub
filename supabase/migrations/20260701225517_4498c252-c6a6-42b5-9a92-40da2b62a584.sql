
-- Fornecedores
CREATE TABLE public.fornecedores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  nome text NOT NULL,
  documento text,
  telefone text,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fornecedores TO authenticated;
GRANT ALL ON public.fornecedores TO service_role;
ALTER TABLE public.fornecedores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "isolamento_tenant" ON public.fornecedores FOR ALL
  USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());
CREATE TRIGGER trg_fornecedores_updated BEFORE UPDATE ON public.fornecedores
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Compras (cabeçalho)
CREATE TABLE public.compras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  fornecedor_id uuid REFERENCES public.fornecedores(id),
  loja_id uuid REFERENCES public.lojas(id),
  data_compra date NOT NULL DEFAULT current_date,
  possui_documento_fiscal boolean NOT NULL DEFAULT false,
  numero_nota_fiscal text,
  chave_acesso_nota text,
  xml_url text,
  valor_total_cents integer NOT NULL DEFAULT 0,
  observacoes text,
  usuario_id uuid REFERENCES auth.users(id),
  processada boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.compras TO authenticated;
GRANT ALL ON public.compras TO service_role;
ALTER TABLE public.compras ENABLE ROW LEVEL SECURITY;
CREATE POLICY "isolamento_tenant" ON public.compras FOR ALL
  USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());
CREATE TRIGGER trg_compras_updated BEFORE UPDATE ON public.compras
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Itens da compra
CREATE TABLE public.compras_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  compra_id uuid NOT NULL REFERENCES public.compras(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  variante_id uuid NOT NULL REFERENCES public.produto_variantes(id),
  quantidade integer NOT NULL CHECK (quantidade > 0),
  custo_unitario_cents integer NOT NULL CHECK (custo_unitario_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.compras_itens TO authenticated;
GRANT ALL ON public.compras_itens TO service_role;
ALTER TABLE public.compras_itens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "isolamento_tenant" ON public.compras_itens FOR ALL
  USING (tenant_id = my_tenant_id()) WITH CHECK (tenant_id = my_tenant_id());

-- Índices
CREATE INDEX idx_compras_tenant_id ON public.compras(tenant_id);
CREATE INDEX idx_compras_fornecedor_id ON public.compras(fornecedor_id);
CREATE INDEX idx_compras_itens_compra_id ON public.compras_itens(compra_id);

-- Function: registrar entrada de compra (idempotente, transacional)
CREATE OR REPLACE FUNCTION public.fn_registrar_entrada_compra(p_compra_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_compra public.compras%ROWTYPE;
  v_fornecedor_nome text;
  v_item record;
  v_produto_id uuid;
  v_itens_processados integer := 0;
BEGIN
  IF p_compra_id IS NULL THEN
    RAISE EXCEPTION 'Compra é obrigatória';
  END IF;

  SELECT * INTO v_compra FROM public.compras
    WHERE id = p_compra_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Compra não encontrada';
  END IF;

  PERFORM public.assert_tenant_member(v_compra.tenant_id);

  IF v_compra.processada THEN
    RAISE EXCEPTION 'Compra já foi processada anteriormente';
  END IF;

  SELECT nome INTO v_fornecedor_nome FROM public.fornecedores
    WHERE id = v_compra.fornecedor_id;
  v_fornecedor_nome := COALESCE(v_fornecedor_nome, 'Fornecedor não informado');

  FOR v_item IN
    SELECT ci.*, pv.produto_id
    FROM public.compras_itens ci
    JOIN public.produto_variantes pv ON pv.id = ci.variante_id
    WHERE ci.compra_id = p_compra_id
      AND ci.tenant_id = v_compra.tenant_id
    FOR UPDATE OF ci
  LOOP
    UPDATE public.produto_variantes
      SET estoque = COALESCE(estoque, 0) + v_item.quantidade
      WHERE id = v_item.variante_id
        AND tenant_id = v_compra.tenant_id;

    UPDATE public.produtos
      SET preco_custo = v_item.custo_unitario_cents,
          updated_at = now()
      WHERE id = v_item.produto_id
        AND tenant_id = v_compra.tenant_id;

    INSERT INTO public.movimentacoes_estoque(tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
    VALUES (
      v_compra.tenant_id,
      v_compra.loja_id,
      v_item.variante_id,
      'ENTRADA',
      v_item.quantidade,
      'Compra #' || p_compra_id::text || ' - ' || v_fornecedor_nome
    );

    v_itens_processados := v_itens_processados + 1;
  END LOOP;

  UPDATE public.compras
    SET processada = true, updated_at = now()
    WHERE id = p_compra_id;

  RETURN jsonb_build_object('ok', true, 'compra_id', p_compra_id, 'itens_processados', v_itens_processados);
END;
$$;
