#!/usr/bin/env bash
# Prueba las migraciones, el seed y las reglas de acceso en un Postgres normal (sin Docker).
# Uso: DATABASE_URL=postgresql://postgres@localhost:5432 pnpm db:test
set -euo pipefail
cd "$(dirname "$0")/.."

BASE_URL="${DATABASE_URL:-postgresql://postgres@localhost:5432}"
DB="arca_test"

psql "$BASE_URL/postgres" -q -v ON_ERROR_STOP=1 -c "drop database if exists $DB" -c "create database $DB"
run() {
  local out
  if ! out=$(psql "$BASE_URL/$DB" -q -t -v ON_ERROR_STOP=1 -f "$1" 2>&1); then
    echo "$out" | grep -v "^\s*$" | tail -20
    echo "✗ Falló $1"
    exit 1
  fi
}

echo "→ Simulación de Supabase"
run supabase/tests/stubs.sql
for f in supabase/migrations/*.sql; do
  echo "→ Migración $(basename "$f")"
  run "$f"
done
echo "→ Seed"
run supabase/seed.sql
for f in supabase/tests/[0-9]*.sql; do
  echo "→ Test $(basename "$f")"
  run "$f"
done
echo "✓ Base de datos OK"
