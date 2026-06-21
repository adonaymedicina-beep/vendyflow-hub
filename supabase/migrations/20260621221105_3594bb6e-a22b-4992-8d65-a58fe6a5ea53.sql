
-- 1. Cabeçalho da contagem
CREATE TABLE public.inventario_contagens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  loja_id uuid NOT NULL REFERENCES public.lojas(id) ON DELETE CASCADE,
  nome text NOT NULL,
  descricao text,
  status text NOT NULL DEFAULT 'em_andamento', -- em_andamento | bipagem_2 | concluida | cancelada
  responsavel_id uuid REFERENCES auth.users(id),
  iniciado_em timestamptz NOT NULL DEFAULT now(),
  finalizado_em timestamptz,
  total_itens_esperados integer DEFAULT 0,
  total_itens_contados integer DEFAULT 0,
  total_divergencias integer DEFAULT 0,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventario_contagens TO authenticated;
GRANT ALL ON public.inventario_contagens TO service_role;

ALTER TABLE public.inventario_contagens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "members_select_contagens" ON public.inventario_contagens
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = auth.uid() AND tenant_id = inventario_contagens.tenant_id));

CREATE POLICY "members_insert_contagens" ON public.inventario_contagens
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = auth.uid() AND tenant_id = inventario_contagens.tenant_id));

CREATE POLICY "members_update_contagens" ON public.inventario_contagens
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = auth.uid() AND tenant_id = inventario_contagens.tenant_id));

CREATE POLICY "members_delete_contagens" ON public.inventario_contagens
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = auth.uid() AND tenant_id = inventario_contagens.tenant_id AND role IN ('owner','admin','gerente')));

CREATE TRIGGER trg_inventario_contagens_updated
  BEFORE UPDATE ON public.inventario_contagens
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_inv_contagens_tenant_loja ON public.inventario_contagens(tenant_id, loja_id, status);

-- 2. Itens da contagem (bipagem dupla)
CREATE TABLE public.inventario_contagem_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  contagem_id uuid NOT NULL REFERENCES public.inventario_contagens(id) ON DELETE CASCADE,
  variante_id uuid NOT NULL REFERENCES public.produto_variantes(id) ON DELETE CASCADE,
  produto_id uuid REFERENCES public.produtos(id) ON DELETE SET NULL,
  codigo_barras text,
  saldo_sistema integer NOT NULL DEFAULT 0,
  bipagem_1 integer,
  bipagem_2 integer,
  bipagem_1_em timestamptz,
  bipagem_2_em timestamptz,
  bipagem_1_user uuid REFERENCES auth.users(id),
  bipagem_2_user uuid REFERENCES auth.users(id),
  quantidade_final integer,
  divergencia integer GENERATED ALWAYS AS (COALESCE(quantidade_final,0) - saldo_sistema) STORED,
  status text NOT NULL DEFAULT 'pendente', -- pendente | bipado_1 | bipado_2 | divergente | confirmado
  observacao text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (contagem_id, variante_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventario_contagem_itens TO authenticated;
GRANT ALL ON public.inventario_contagem_itens TO service_role;

ALTER TABLE public.inventario_contagem_itens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "members_all_contagem_itens" ON public.inventario_contagem_itens
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = auth.uid() AND tenant_id = inventario_contagem_itens.tenant_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = auth.uid() AND tenant_id = inventario_contagem_itens.tenant_id));

CREATE TRIGGER trg_inventario_itens_updated
  BEFORE UPDATE ON public.inventario_contagem_itens
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_inv_itens_contagem ON public.inventario_contagem_itens(contagem_id, status);
CREATE INDEX idx_inv_itens_variante ON public.inventario_contagem_itens(variante_id);

-- 3. RPC: finalizar contagem, ajustando estoque
CREATE OR REPLACE FUNCTION public.finalizar_inventario(_contagem_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _c record;
  _it record;
  _ajustes integer := 0;
BEGIN
  SELECT * INTO _c FROM public.inventario_contagens WHERE id = _contagem_id;
  IF _c IS NULL THEN RAISE EXCEPTION 'Contagem não encontrada'; END IF;
  PERFORM public.assert_tenant_member(_c.tenant_id);
  IF _c.status = 'concluida' THEN RAISE EXCEPTION 'Contagem já concluída'; END IF;

  FOR _it IN
    SELECT * FROM public.inventario_contagem_itens
    WHERE contagem_id = _contagem_id AND quantidade_final IS NOT NULL
  LOOP
    IF _it.quantidade_final <> _it.saldo_sistema THEN
      UPDATE public.produto_variantes
        SET estoque = _it.quantidade_final
        WHERE id = _it.variante_id AND tenant_id = _c.tenant_id;

      INSERT INTO public.movimentacoes_estoque(tenant_id, loja_id, variante_id, tipo, quantidade, motivo)
      VALUES (_c.tenant_id, _c.loja_id, _it.variante_id, 'ajuste',
              _it.quantidade_final - _it.saldo_sistema,
              'Auditoria de estoque #' || _contagem_id);

      _ajustes := _ajustes + 1;
    END IF;
  END LOOP;

  UPDATE public.inventario_contagens
    SET status = 'concluida', finalizado_em = now(),
        total_divergencias = _ajustes
    WHERE id = _contagem_id;

  RETURN jsonb_build_object('ok', true, 'ajustes', _ajustes);
END;
$$;
