#!/usr/bin/env bash
# Copia SCHEMA + DADOS do banco antigo para o novo.
#
# Pré-requisitos: Supabase CLI e psql instalados.
# Variáveis:
#   OLD_DB_URL  postgresql://postgres:SENHA@HOST:5432/postgres   (banco ANTIGO)
#   NEW_DB_URL  postgresql://postgres:SENHA@db.REF.supabase.co:5432/postgres (banco NOVO)
#
# Ordem recomendada (o schema vem das migrations, o dump traz só os dados):
#   1) supabase link --project-ref <REF_NOVO> && supabase db push     # aplica as 217 migrations
#   2) ./scripts/migracao/dump-e-restore.sh                            # copia os dados
#   3) rodar scripts/migracao/vault-novo-projeto.sql
set -euo pipefail

: "${OLD_DB_URL:?Defina OLD_DB_URL}"
: "${NEW_DB_URL:?Defina NEW_DB_URL}"
OUT="${OUT:-./migracao-dump}"
mkdir -p "$OUT"

echo "1/3  Exportando dados do banco antigo (public + auth)..."
supabase db dump --db-url "$OLD_DB_URL" --data-only --use-copy \
  -s public,auth -f "$OUT/dados.sql"

echo "2/3  Importando no banco novo (triggers desligados durante a carga)..."
psql "$NEW_DB_URL" -v ON_ERROR_STOP=1 --single-transaction \
  -c "SET session_replication_role = replica;" \
  -f "$OUT/dados.sql"

echo "3/3  Conferência de contagens (antigo x novo):"
for t in public.tenants public.lojas public.produtos public.clientes public.vendas auth.users; do
  a=$(psql "$OLD_DB_URL" -Atc "select count(*) from $t" 2>/dev/null || echo "?")
  b=$(psql "$NEW_DB_URL" -Atc "select count(*) from $t" 2>/dev/null || echo "?")
  printf "  %-18s antigo=%-8s novo=%-8s %s\n" "$t" "$a" "$b" "$([ "$a" = "$b" ] && echo OK || echo DIFERENTE)"
done
echo "Pronto. Arquivos em $OUT (contêm dados reais — não suba no GitHub)."
