# Testes de integração — `finalizar_venda` / `cancelar_venda_completo`

Estes testes rodam **contra um banco Supabase local real** (Docker). Não há
mock — o objetivo é exercitar a função SQL de ponta a ponta e detectar
regressões como a que reintroduziu 6 defeitos críticos na `finalizar_venda`.

## Pré-requisitos

- Docker Desktop rodando.
- Supabase CLI instalada (`brew install supabase/tap/supabase` ou
  https://supabase.com/docs/guides/cli).
- Node/Bun com dependências instaladas (`bun install`).

## Como rodar

Um único comando faz tudo — sobe o Supabase local, aplica todas as
migrations do repo, roda a suíte e (opcionalmente) derruba o Supabase:

```bash
bun run test:integration        # sobe → testa → derruba
bun run test:integration:keep   # sobe → testa → deixa rodando (mais rápido para iterar)
```

O script (`scripts/test-integration.sh`) espera o Postgres ficar `healthy`
antes de disparar o vitest, então na primeira execução leva ~1min baixando
imagens Docker.

Testes unitários continuam em `bun run test` (apenas `src/lib/__tests__/*.test.ts`,
sem entrar em `integration/`).

## O que a suíte cobre

### `finalizar_venda` — casos que DEVEM PASSAR

- Venda simples em dinheiro (com sessão de caixa aberta).
- Desconto no item em % e em reais.
- Desconto na venda inteira.
- Cupom válido (percentual e valor fixo).
- Dois vendedores com rateio somando 100%.
- Venda no crediário dentro do limite de crédito.
- Troco (dinheiro com `valor_recebido > valor`).
- **Idempotência**: mesma `idempotency_key` chamada duas vezes retorna
  a mesma `venda_id` sem duplicar itens, pagamentos, estoque ou comissões.

### `finalizar_venda` — casos que DEVEM FALHAR (com mensagem específica)

- Estoque insuficiente → `Estoque insuficiente para a variante ...`
- Produto inativo → `Produto inativo não pode ser vendido`
- `preco_unitario` no payload é **ignorado** — o total tem que bater com
  `produtos.preco_venda`, não com o valor forjado no payload.
- Cupom esgotado (usage_limit atingido) → `Cupom inválido, expirado ou esgotado`
- Cupom expirado (validity_date < hoje) → mesma mensagem.
- Cupom abaixo da compra mínima → `Compra mínima para o cupom não atingida ...`
- Vendedores com soma ≠ 100 → `Soma dos percentuais dos vendedores deve ser 100 ...`
- Vendedor de outro tenant → `Vendedor ... não pertence a este tenant`
- Crediário acima do limite → `Limite de crédito excedido ...`
- Pagamentos que não fecham → `Pagamentos não fecham com o total da venda ...`

### `cancelar_venda_completo`

- Estorna o estoque de cada item (variante volta ao valor inicial).
- Devolve o crédito consumido em `credito_loja`/`saldo_troca`.
- Decrementa `usage_count` do cupom (e limpa `cupom_usos`).
- Cancela todas as parcelas do crediário.

## Estrutura

- `_fixture.ts` — helpers para criar tenant, loja, usuário owner autenticado,
  produto+variante, cliente, cupom, sessão de caixa. Cada teste cria seu
  próprio tenant (isolamento total).
- `_client.ts` — instancia service_role (fixture) e anon (chamada da RPC).
- `finalizar-venda.test.ts` — casos happy path + falhas.
- `cancelar-venda.test.ts` — casos de cancelamento.

## Debug rápido

- `supabase status` mostra URLs e chaves do stack local.
- `supabase db reset` reaplica todas as migrations do zero.
- Studio local: http://127.0.0.1:54323
