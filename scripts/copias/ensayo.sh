#!/usr/bin/env bash
# Ensayo de recuperación (NFR-06): descifra una copia, la restaura en un
# Supabase vacío y aislado (Docker, en esta máquina) y comprueba que no falta
# nada. Nunca se conecta a un proyecto de verdad.
#
#   ensayo.sh <copia.tar.gpg> [informe.md]
#
# Necesita BACKUP_PASSPHRASE. Sale con error si algo no cuadra.
set -euo pipefail
backup="$(realpath "${1:?Falta la copia}")"
report="$(realpath -m "${2:-ensayo.md}")"
: "${BACKUP_PASSPHRASE:?Falta BACKUP_PASSPHRASE}"
umask 077
began=$SECONDS
work="$(mktemp -d)"
stack="$work/pila"
copia="$work/copia"
mkdir -p "$stack" "$copia" "$work/vuelta"
finish() {
  supabase stop --no-backup --workdir "$stack" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap finish EXIT
problems=()

gpg --batch --quiet --pinentry-mode loopback --passphrase-fd 3 -d "$backup" 3<<<"$BACKUP_PASSPHRASE" |
  tar -C "$copia" -xzf -
(cd "$copia" && sha256sum --quiet -c SHA256SUMS)
echo "Copia descifrada e íntegra."

# Puertos y nombre propios, para no tocar otro Supabase local.
supabase init --workdir "$stack" --yes >/dev/null 2>&1
sed -i -E 's/^project_id = .*/project_id = "ensayo-copias"/; s/\b543([0-9]{2})\b/553\1/g' "$stack/supabase/config.toml"
mkdir -p "$stack/supabase/.temp"
[[ ! -d "$copia/versiones" ]] || cp -R "$copia/versiones/." "$stack/supabase/.temp/"
supabase start --workdir "$stack" \
  -x studio,imgproxy,edge-runtime,logflare,vector,supavisor,postgres-meta,realtime,mailpit >/dev/null 2>"$work/error" ||
  { cat "$work/error" >&2; exit 1; }
url="postgresql://postgres:postgres@127.0.0.1:55322/postgres"
sql() { psql "$url" -X -v ON_ERROR_STOP=1 -At "$@"; }

echo "Restaurando la base de datos…"
# Los ajustes de roles dependen de la plataforma: los que ya existan o no se
# puedan cambiar no impiden restaurar los datos.
psql "$url" -X -q -f "$copia/roles.sql" >/dev/null 2>&1 || true
# Las tablas vacías no se cargan: así, una tabla interna nueva de Supabase que
# nadie usa no impide recuperar el resto.
awk '/^COPY .* FROM stdin;$/ {head=$0; next}
     head != "" && /^\\\.$/ {head=""; next}
     head != "" {print head; head=""}
     {print}' "$copia/datos.sql" >"$work/datos.sql"
sql -q --single-transaction -f "$copia/estructura.sql" \
  -c 'set session_replication_role = replica' -f "$work/datos.sql" \
  -c 'set session_replication_role = origin' -f "$copia/extras.sql" >/dev/null
sql -q -c 'drop schema if exists supabase_migrations cascade' >/dev/null 2>&1
sql -q --single-transaction -f "$copia/migraciones-estructura.sql" -f "$copia/migraciones-datos.sql" >/dev/null

echo "Restaurando los archivos…"
for bucket in "$copia"/archivos/*/; do
  [[ -d "$bucket" ]] || continue
  name="$(basename "$bucket")"
  (cd "$copia/archivos" && supabase storage cp -r "$name" ss:/// --local --experimental -j 4 --workdir "$stack") \
    >/dev/null 2>"$work/error" </dev/null || { cat "$work/error" >&2; exit 1; }
done
restored=$((SECONDS - began))

echo "Comprobando…"
# 1. Mismas filas en cada tabla que en la copia.
awk '/^COPY .* FROM stdin;$/ {t=$2; n=0; inside=1; next}
     inside && /^\\\.$/ {print t "\t" n; inside=0; next}
     inside {n++}' "$copia/datos.sql" >"$work/esperado"
rows=0
while IFS=$'\t' read -r table expected; do
  # Una tabla interna vacía puede no existir en otra versión de Supabase.
  [[ "$expected" != 0 || "$(sql -c "select to_regclass('$table') is not null" </dev/null)" == t ]] || continue
  actual="$(sql -c "select count(*) from $table" </dev/null)"
  rows=$((rows + actual))
  [[ "$actual" == "$expected" ]] || problems+=("$table: $actual filas restauradas de $expected")
done <"$work/esperado"
tables="$(wc -l <"$work/esperado")"
[[ "$tables" -gt 0 ]] || problems+=("la copia no trae ninguna tabla")

# 2. El libro contable cuadra, asiento por asiento.
unbalanced="$(sql -c "select count(*) from (select entry_id from public.ledger_lines group by entry_id having sum(debit_cents) <> sum(credit_cents)) x")"
[[ "$unbalanced" == 0 ]] || problems+=("$unbalanced asientos del libro no cuadran")

# 3. Los archivos vuelven idénticos del almacén restaurado.
for bucket in "$copia"/archivos/*/; do
  [[ -d "$bucket" ]] || continue
  supabase storage cp -r "ss:///$(basename "$bucket")" "$work/vuelta" --local --experimental -j 4 --workdir "$stack" \
    >/dev/null 2>"$work/error" </dev/null || { cat "$work/error" >&2; exit 1; }
done
files="$(find "$copia/archivos" -type f | wc -l)"
diff -rq "$copia/archivos" "$work/vuelta" >"$work/diferencias" 2>&1 ||
  problems+=("$(wc -l <"$work/diferencias") archivos no han vuelto idénticos")

# 4. Cada paquete que alguien puede descargar existe y su huella es la que se
# guardó al subirlo.
packages=0
while IFS='|' read -r path hash; do
  [[ -n "$path" ]] || continue
  packages=$((packages + 1))
  found="$(sha256sum "$work/vuelta/artifact-files/$path" 2>/dev/null | cut -d' ' -f1 || true)"
  [[ "$found" == "$hash" ]] || problems+=("paquete ${path%%/*}: $([[ -n "$found" ]] && echo "huella distinta" || echo "falta el archivo")")
done < <(sql -c "select file_path, sha256 from public.artifact_versions where review_status not in ('rejected')")

# 5. Las protecciones que no vienen en la copia estándar están puestas.
policies="$(sql -c "select count(*) from pg_policies where schemaname = 'storage'")"
expected_policies="$(grep -c '^create policy' "$copia/extras.sql" || true)"
[[ "$policies" -ge "$expected_policies" && "$expected_policies" -gt 0 ]] || problems+=("faltan reglas de acceso a los archivos")
signup="$(sql -c "select count(*) from pg_trigger where tgname = 'on_auth_user_created'")"
[[ "$signup" == 1 ]] || problems+=("falta el disparador que crea el perfil al registrarse")

taken="$(cat "$copia/FECHA")"
age_h=$((($(date -u +%s) - $(date -u -d "$(sed -E 's/(....)(..)(..)T(..)(..)(..)Z/\1-\2-\3T\4:\5:\6Z/' <<<"$taken")" +%s)) / 3600))
{
  echo "# Ensayo de recuperación"
  echo
  if [[ ${#problems[@]} -eq 0 ]]; then echo "**Resultado: correcto.**"; else echo "**Resultado: con fallos.**"; fi
  echo
  echo "| Medida | Resultado | Objetivo |"
  echo "| --- | --- | --- |"
  echo "| Copia usada | $taken | |"
  echo "| Datos que se perderían (RPO) | lo ocurrido desde la copia: $age_h h | 24 h o menos |"
  echo "| Tiempo de recuperación (RTO), sin contar crear el proyecto | $((restored / 60)) min $((restored % 60)) s | 4 h o menos |"
  echo "| Tablas y filas restauradas | $tables tablas, $rows filas | todas |"
  echo "| Archivos idénticos | $files | todos |"
  echo "| Paquetes comprobados por su huella | $packages | todos |"
  if [[ ${#problems[@]} -gt 0 ]]; then
    echo
    printf -- '- %s\n' "${problems[@]}"
  fi
} >"$report"
cat "$report"
[[ ${#problems[@]} -eq 0 ]]
