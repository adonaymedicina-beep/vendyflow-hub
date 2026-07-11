-- V-23: Remover tabela órfã public.variantes_produto (grafia invertida da
-- canônica public.produto_variantes). Já confirmado:
--   * parcelas_crediario / boletos_crediario dropadas em migration anterior;
--   * variantes_produto tem 3 linhas legadas e ZERO dependências reais
--     (estoque_movimentacoes.variante_id e itens_encomenda.variante_id
--     têm 0 linhas não-nulas); itens_venda.variante_id referencia
--     produto_variantes, não esta tabela.
DROP TABLE IF EXISTS public.variantes_produto CASCADE;