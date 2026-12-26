-- P1: fechar_caixa passa a descontar da gaveta o estorno em dinheiro de vendas canceladas.
-- Antes: tipo 'estorno_cancelamento' era ignorado e o esperado ficava inflado.
-- Só estornos em dinheiro saem da gaveta (descricao termina com '(dinheiro)').
DO $mig$
DECLARE
  v_def text;
  v_old text := $q$COALESCE(SUM(CASE WHEN tipo IN ('sangria','saida','despesa') THEN valor ELSE 0 END), 0)$q$;
  v_new text := $q$COALESCE(SUM(CASE WHEN tipo IN ('sangria','saida','despesa')
                             OR (tipo = 'estorno_cancelamento' AND descricao LIKE '%(dinheiro)') THEN valor ELSE 0 END), 0)$q$;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO v_def
    FROM pg_proc p WHERE p.proname = 'fechar_caixa' AND p.pronamespace = 'public'::regnamespace;
  IF v_def IS NULL OR position(v_old in v_def) = 0 THEN
    RAISE EXCEPTION 'fechar_caixa: trecho esperado não encontrado';
  END IF;
  EXECUTE replace(v_def, v_old, v_new);
END
$mig$;
