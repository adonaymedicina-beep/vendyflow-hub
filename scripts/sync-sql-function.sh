#!/usr/bin/env bash
# Gera uma migration a partir de db/functions/<nome>.sql.
# Uso: bash scripts/sync-sql-function.sh finalizar_venda
set -euo pipefail

NAME="${1:-}"
if [[ -z "$NAME" ]]; then
  echo "Uso: $0 <nome-da-funcao>" >&2
  echo "Ex.: $0 finalizar_venda" >&2
  exit 1
fi

SRC="db/functions/${NAME}.sql"
if [[ ! -f "$SRC" ]]; then
  echo "Arquivo não encontrado: $SRC" >&2
  exit 1
fi

TS="$(date -u +%Y%m%d%H%M%S)"
OUT="supabase/migrations/${TS}_sync_${NAME}.sql"

{
  echo "-- Auto-gerado por scripts/sync-sql-function.sh a partir de ${SRC}."
  echo "-- Não edite este arquivo diretamente — edite ${SRC} e regenere."
  echo
  cat "$SRC"
} > "$OUT"

echo "Migration criada: $OUT"
