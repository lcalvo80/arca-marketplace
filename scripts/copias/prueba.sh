#!/usr/bin/env bash
# Prueba de las copias (CI o local) contra el Supabase de `supabase start`:
# una copia con un paquete se restaura entera, y una copia con un paquete
# estropeado hace fallar el ensayo.
set -euo pipefail
cd "$(dirname "$0")/../.."
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
BACKUP_PASSPHRASE="$(openssl rand -hex 32)"
export BACKUP_PASSPHRASE
db=postgresql://postgres:postgres@127.0.0.1:54322/postgres

mkdir -p "$out/copia-prueba"
echo "paquete de prueba" >"$out/copia-prueba/p.zip"
hash="$(sha256sum "$out/copia-prueba/p.zip" | cut -d' ' -f1)"
supabase storage cp "$out/copia-prueba/p.zip" ss:///artifact-files/copia-prueba/p.zip --local --experimental >/dev/null 2>&1
version() {
  psql "$db" -X -q -v ON_ERROR_STOP=1 -c "insert into public.artifact_versions
    (artifact_id, version, file_path, file_size, sha256, review_status)
    select id, '$1', 'copia-prueba/p.zip', 18, '$2', 'approved' from public.artifacts order by slug limit 1"
}

# El proyecto de verdad puede llevar una versión de auth más nueva que la del
# ensayo: una columna de más en una tabla interna vacía no debe impedirlo.
auth="alter table auth.custom_oauth_providers"
admin=postgresql://supabase_admin:postgres@127.0.0.1:54322/postgres
psql "$admin" -X -q -v ON_ERROR_STOP=1 -c "$auth add column columna_nueva text"
trap 'psql "$admin" -X -q -c "$auth drop column if exists columna_nueva"; rm -rf "$out"' EXIT

version 99.0.0 "$hash"
scripts/copias/crear.sh "$out/bien" --local
scripts/copias/ensayo.sh "$out"/bien/*.tar.gpg "$out/bien.md"

version 99.0.1 "$(printf '0%.0s' {1..64})"
scripts/copias/crear.sh "$out/mal" --local
if scripts/copias/ensayo.sh "$out"/mal/*.tar.gpg "$out/mal.md" >/dev/null; then
  echo "El ensayo no ha detectado el paquete estropeado" >&2
  exit 1
fi
grep -q "huella distinta" "$out/mal.md"
echo "Prueba superada: el ensayo restaura una copia buena y rechaza una mala."
