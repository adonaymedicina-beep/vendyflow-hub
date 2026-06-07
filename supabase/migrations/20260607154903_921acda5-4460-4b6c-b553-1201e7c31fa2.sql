DO $$
BEGIN
    -- Clientes
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Contadores podem ler clientes') THEN
        CREATE POLICY "Contadores podem ler clientes" ON public.clientes FOR SELECT USING (public.is_contador());
    END IF;
    -- Lojas
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Contadores podem ler lojas') THEN
        CREATE POLICY "Contadores podem ler lojas" ON public.lojas FOR SELECT USING (public.is_contador());
    END IF;
    -- Estoque Movimentacoes
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Contadores podem ler estoque') THEN
        CREATE POLICY "Contadores podem ler estoque" ON public.estoque_movimentacoes FOR SELECT USING (public.is_contador());
    END IF;
END $$;
