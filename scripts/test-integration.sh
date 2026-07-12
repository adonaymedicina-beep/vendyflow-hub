#!/usr/bin/env bash
# Sobe Supabase local, aplica todas as migrations, roda a suíte de integração
# e (por padrão) derruba o Supabase no final.
#
# Uso:
#   ./scripts/test-integration.sh          # sobe → testa → derruba
#   ./scripts/test-integration.sh --keep   # sobe → testa → deixa rodando

set -euo pipefail

KEEP=0
if [[ "${1:-}" == "--keep" ]]; then KEEP=1; fi

if ! command -v supabase >/dev/null 2>&1; then
  echo "❌ Supabase CLI não encontrada. Instale com:"
  echo "   brew install supabase/tap/supabase"
  echo "   (ou veja https://supabase.com/docs/guides/cli)"
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "❌ Docker não está rodando. Abra o Docker Desktop e tente de novo."
  exit 1
fi

cleanup() {
  if [[ "$KEEP" -eq 0 ]]; then
    echo ""
    echo "🧹 Derrubando Supabase local..."
    supabase stop --no-backup >/dev/null 2>&1 || true
  else
    echo ""
    echo "ℹ️  Supabase local continua rodando (--keep). Use 'supabase stop' quando terminar."
  fi
}
trap cleanup EXIT

echo "🚀 Subindo Supabase local (pode demorar ~1min na primeira vez)..."
supabase start >/tmp/supabase-start.log 2>&1 || {
  echo "❌ Falha ao subir supabase. Log:"
  cat /tmp/supabase-start.log
  exit 1
}

# Extrai URL, anon e service_role da saída do `supabase status`.
STATUS=$(supabase status -o env 2>/dev/null || supabase status)
API_URL=$(echo "$STATUS" | grep -E "^(API_URL|API URL)" | head -1 | sed -E 's/.*[= ]//;s/"//g' | tr -d ' ')
ANON=$(echo "$STATUS" | grep -E "^(ANON_KEY|anon key)" | head -1 | sed -E 's/.*[= :]//;s/"//g' | tr -d ' ')
SERVICE=$(echo "$STATUS" | grep -E "^(SERVICE_ROLE_KEY|service_role key)" | head -1 | sed -E 's/.*[= :]//;s/"//g' | tr -d ' ')

if [[ -z "$API_URL" || -z "$ANON" || -z "$SERVICE" ]]; then
  echo "❌ Não consegui extrair URL/keys de 'supabase status'. Rode manualmente e exporte:"
  echo "   TEST_SUPABASE_URL, TEST_SUPABASE_ANON_KEY, TEST_SUPABASE_SERVICE_ROLE_KEY"
  supabase status
  exit 1
fi

export TEST_SUPABASE_URL="$API_URL"
export TEST_SUPABASE_ANON_KEY="$ANON"
export TEST_SUPABASE_SERVICE_ROLE_KEY="$SERVICE"

echo "✅ Supabase local pronto em $TEST_SUPABASE_URL"
echo ""
echo "🧪 Rodando testes de integração..."
bunx vitest run --config vitest.integration.config.ts
