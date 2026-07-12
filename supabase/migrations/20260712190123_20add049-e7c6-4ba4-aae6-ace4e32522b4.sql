-- Etapa 2: remove triggers legados em public.vendas.
-- Eles hoje não duplicam nada por ACIDENTE — a finalizar_venda insere a
-- venda com total=0 e só depois faz UPDATE com o valor real, então os
-- AFTER INSERT calculam sobre zero e nada é gravado. No dia em que alguém
-- inserir a venda já com o total correto, pontos e comissões seriam
-- gravados em dobro, em silêncio. A lógica de fidelidade e comissão vive
-- dentro da finalizar_venda (fonte da verdade).

DROP TRIGGER IF EXISTS tr_vendas_fidelidade_after_insert ON public.vendas;
DROP TRIGGER IF EXISTS trg_processar_fidelidade_venda    ON public.vendas;
DROP TRIGGER IF EXISTS tr_vendas_comissao_after_insert   ON public.vendas;

-- Funções órfãs (só eram usadas pelos triggers acima).
DROP FUNCTION IF EXISTS public.fn_processar_fidelidade_venda();
DROP FUNCTION IF EXISTS public.fn_processar_comissao_venda();

-- Intencionalmente NÃO removidos nesta etapa:
--   tr_vendas_financeiro_after_insert / fn_gerar_contas_receber_venda
--     → cairão na Etapa 3, junto com a nova geração de recebíveis de cartão.
--   trg_gerar_comissao_venda / gerar_comissao_venda
--     → fora do escopo desta etapa; segue registrado como bomba-relógio.