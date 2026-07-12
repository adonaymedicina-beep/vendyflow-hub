# Funções SQL versionadas

Cada arquivo aqui é a **fonte da verdade** do corpo de uma função Postgres crítica.
Toda alteração vira um diff legível no git, em vez de reaparecer como uma
migration nova reescrevendo tudo do zero (foi assim que a `finalizar_venda`
reintroduziu 6 defeitos críticos).

## Fluxo para alterar `finalizar_venda`

1. Edite **`db/functions/finalizar_venda.sql`** — o arquivo inteiro é passado
   ao Postgres como um `CREATE OR REPLACE FUNCTION`. Não crie migrations
   soltas com o corpo da função inline.
2. Gere uma migration que aplica esse arquivo:

   ```bash
   bash scripts/sync-sql-function.sh finalizar_venda
   ```

   Isso cria `supabase/migrations/<timestamp>_sync_finalizar_venda.sql` contendo
   exatamente o conteúdo atual de `db/functions/finalizar_venda.sql`.
3. Commit **os dois arquivos juntos** (o `.sql` da função + a migration gerada).
   O PR mostra o diff real da função — não um paredão de 500 linhas novas.
4. Rode `bun run test:integration` antes de subir. A suíte de integração
   (`src/lib/__tests__/integration/finalizar-venda.test.ts`) é a rede que
   pega regressões.

## Regras

- Nunca edite migrations antigas de `finalizar_venda` — elas são histórico.
- Nunca crie uma migration nova com `CREATE OR REPLACE FUNCTION public.finalizar_venda`
  inline. Passe sempre pelo arquivo canônico.
- Se precisar de uma alteração que não seja só corpo (assinatura, grants,
  policies), coloque isso em uma migration separada, mas mantenha o corpo
  aqui.
