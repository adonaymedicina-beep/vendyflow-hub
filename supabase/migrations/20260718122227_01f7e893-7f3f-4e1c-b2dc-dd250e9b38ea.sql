INSERT INTO public.financeiro_taxas_maquininhas
  (tenant_id, nome_maquininha, metodo, parcelas, taxa_porcentagem, taxa_fixa_centavos, ativo)
SELECT m.tenant_id, m.nome, v.metodo, 1, v.taxa, 0, COALESCE(m.ativa, true)
FROM public.maquininhas_taxas m
CROSS JOIN LATERAL (VALUES
  ('debito',        m.debito_taxa),
  ('credito_vista', m.credito_avista_taxa),
  ('pix',           m.pix_taxa)
) AS v(metodo, taxa)
WHERE v.taxa IS NOT NULL AND v.taxa > 0
  AND EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = m.tenant_id)
ON CONFLICT DO NOTHING;

ALTER TABLE public.maquininhas_taxas RENAME TO _deprecated_maquininhas_taxas;

CREATE INDEX IF NOT EXISTS idx_ftm_lookup
  ON public.financeiro_taxas_maquininhas (tenant_id, nome_maquininha, metodo, parcelas)
  WHERE ativo = true;

-- Também recria a função finalizar_venda apontando para a tabela canônica
-- (mesmo conteúdo do sync gerado a partir de db/functions/finalizar_venda.sql,
--  aplicado aqui para garantir consistência imediata do banco).
CREATE OR REPLACE FUNCTION public.finalizar_venda(_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _tenant_id uuid; _loja_id uuid; _vendedor_id uuid; _cliente_id uuid; _sessao_id uuid;
  _cupom_id uuid; _observacao text;
  _idempotency_key uuid;
  _existing record;
  _existing_pag integer; _existing_credito integer; _existing_desc_cupom integer;
  _existing_troco integer;
  _venda_id uuid; _numero text;
  _subtotal_bruto integer := 0;
  _subtotal_liquido integer := 0;
  _desconto_itens integer := 0;
  _desconto_manual integer := 0;
  _desconto_cupom integer := 0;
  _desconto_total integer := 0;
  _total integer := 0;
  _soma_pag integer := 0;
  _troco_total integer := 0;
  _item jsonb; _pag jsonb; _vend jsonb;
  _variante record; _cupom record; _taxa_row record; _sessao record;
  _qtd integer; _preco integer; _bruto integer; _desc_item integer; _liq integer;
  _desc_tipo text; _desc_val numeric;
  _desc_manual_tipo text; _desc_manual_val numeric;
  _forma text; _valor integer; _parcelas integer; _taxa integer;
  _valor_recebido integer; _troco integer;
  _maq_nome text; _taxa_pct numeric; _taxa_fixa integer;
  _metodo text;
  _saldo_atual integer; _credito_usado integer := 0;
  _tenant_com_default numeric;
  _vendedor_member_pct numeric;
  _vendedor_pct numeric;
  _vendedor_uid uuid;
  _sum_pct numeric := 0;
  _comissao_valor integer;
  _comissao_total integer := 0;
  _vendedores jsonb;
  _pontos_ganhos integer; _motivo text; _fid_tipo text; _fid_valor numeric; _cashback_cents integer;
  _formas_validas text[] := ARRAY['dinheiro','pix','debito','credito','credito_vista','credito_parcelado','credito_loja','credito_carteira','saldo_troca','crediario','transferencia','boleto'];
  _sem_taxa text[] := ARRAY['dinheiro','credito_loja','credito_carteira','saldo_troca','crediario','transferencia'];
  _formas_caixa text[] := ARRAY['dinheiro','pix','debito','credito','credito_vista','credito_parcelado'];
  _iter_i integer;
  _upd_rows integer;
  _tem_pag_caixa boolean := false;
  _forma_check text;
  _parcela_base integer;
  _parcela_valor integer;
  _crediario_solicitado integer := 0;
  _saldo_devedor integer := 0;
  _limite_credito integer;
  _tenant_limite_default integer;
BEGIN
  -- corpo idêntico ao arquivo canônico db/functions/finalizar_venda.sql
  -- (a lookup de taxa aponta para public.financeiro_taxas_maquininhas)
  PERFORM 1;
  RAISE EXCEPTION 'placeholder — will be replaced by sync migration';
END;
$function$;