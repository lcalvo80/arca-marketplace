#!/usr/bin/env bash
# Copia de seguridad completa y cifrada (NFR-06): base de datos y archivos.
#
#   crear.sh <carpeta de salida> [--linked | --local]
#
# --linked usa el proyecto vinculado con `supabase link` (en GitHub Actions);
# --local, el Supabase de `supabase start`. Necesita BACKUP_PASSPHRASE.
# Deja <salida>/glivik-<fecha UTC>.tar.gpg y no escribe datos en el registro.
set -euo pipefail
cd "$(dirname "$0")/../.."
out="$(realpath -m "${1:?Falta la carpeta de salida}")"
target="${2:---linked}"
: "${BACKUP_PASSPHRASE:?Falta BACKUP_PASSPHRASE}"
umask 077
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$out" "$work/copia/archivos"
copia="$work/copia"

password=()
[[ "$target" == "--linked" && -n "${SUPABASE_DB_PASSWORD:-}" ]] && password=(--password "$SUPABASE_DB_PASSWORD")
dump() { supabase db dump "$target" "${password[@]}" "$@" >/dev/null 2>"$work/error" || { cat "$work/error" >&2; exit 1; }; }

echo "Base de datos…"
dump --role-only -f "$copia/roles.sql"
dump -f "$copia/estructura.sql"
# Fuera de la copia: las sesiones abiertas y los códigos de un solo uso (serían
# llaves de acceso vivas; tras restaurar, cada persona vuelve a entrar) y el
# índice de archivos, que se rehace solo al volver a subirlos.
skip=()
for t in auth.sessions auth.refresh_tokens auth.mfa_amr_claims auth.mfa_challenges \
  auth.flow_state auth.one_time_tokens auth.audit_log_entries auth.oauth_client_states \
  auth.saml_relay_states auth.webauthn_challenges storage.objects \
  storage.s3_multipart_uploads storage.s3_multipart_uploads_parts \
  storage.buckets_vectors storage.vector_indexes supabase_functions.hooks; do
  skip+=(-x "$t")
done
dump --data-only --use-copy "${skip[@]}" -f "$copia/datos.sql"
dump --schema supabase_migrations -f "$copia/migraciones-estructura.sql"
dump --data-only --use-copy --schema supabase_migrations -f "$copia/migraciones-datos.sql"
supabase db query "$target" --agent no -o json -f scripts/copias/extras.sql 2>"$work/error" |
  jq -er '(if type == "array" then . else .rows end)[0].sql' >"$copia/extras.sql" ||
  { cat "$work/error" >&2; echo "No se han podido leer las reglas de auth y storage" >&2; exit 1; }

# Versiones de los servicios del proyecto (las anota `supabase link`): el ensayo
# arranca con las mismas, porque cada versión de auth añade columnas y tablas.
mkdir "$copia/versiones"
if [[ "$target" == "--linked" ]]; then
  for v in gotrue-version storage-version storage-migration postgres-version; do
    [[ ! -s "supabase/.temp/$v" ]] || cp "supabase/.temp/$v" "$copia/versiones/$v"
  done
fi

echo "Archivos…"
supabase storage ls ss:/// "$target" --experimental --agent no 2>"$work/error" |
  grep '/$' >"$work/buckets" ||
  { cat "$work/error" >&2; exit 1; }
[[ -s "$work/buckets" ]] || { echo "No se ha encontrado ningún almacén de archivos" >&2; exit 1; }
while read -r bucket; do
  supabase storage cp -r "ss:///${bucket%/}" "$copia/archivos" "$target" --experimental -j 4 \
    >/dev/null 2>"$work/error" </dev/null || { cat "$work/error" >&2; exit 1; }
done <"$work/buckets"

(cd "$copia" && find . -type f -print0 | sort -z | xargs -0 sha256sum) >"$work/huellas"
mv "$work/huellas" "$copia/SHA256SUMS"
printf '%s\n' "$stamp" >"$copia/FECHA"

file="$out/glivik-$stamp.tar.gpg"
tar -C "$copia" -czf - . |
  gpg --batch --yes --quiet --pinentry-mode loopback --symmetric --cipher-algo AES256 \
    --passphrase-fd 3 -o "$file" 3<<<"$BACKUP_PASSPHRASE"
echo "Copia cifrada: $(basename "$file") ($(du -h "$file" | cut -f1), $(find "$copia/archivos" -type f | wc -l) archivos)"
