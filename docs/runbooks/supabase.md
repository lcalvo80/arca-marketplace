# Configurar Supabase (arca-dev)

Guía para el responsable. Se hace una sola vez y lleva unos 20 minutos. **Ninguna clave se pega en el chat, en el código ni en un commit**: todas van a los ajustes de GitHub, Vercel o Supabase.

`arca-prod` se crea más adelante, antes de la orden «publica en producción», repitiendo los mismos pasos con el entorno `production`.

## 1. Crear el proyecto

1. En [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
2. Nombre `arca-dev`, plan **Free**, región **Central EU (Frankfurt)**. (El proyecto `arca-dev` actual quedó en eu-west-1, Irlanda: comprobado el 30/12/2026.)
3. Genera la contraseña de la base de datos y guárdala en tu gestor de contraseñas: se usa en el paso 2.

> El plan gratuito pausa el proyecto tras 7 días sin actividad. Se reactiva desde el panel con un clic.

## 2. GitHub: que las migraciones se apliquen solas

Repositorio → **Settings → Environments → New environment** → `development`. Dentro:

| Tipo     | Nombre                  | Dónde se saca                                                     |
| -------- | ----------------------- | ----------------------------------------------------------------- |
| Secret   | `SUPABASE_ACCESS_TOKEN` | Supabase → tu avatar → **Account → Access Tokens** → nuevo token  |
| Secret   | `SUPABASE_DB_PASSWORD`  | La contraseña del paso 1                                          |
| Variable | `SUPABASE_PROJECT_ID`   | Supabase → **Project Settings → General → Project ID** (el `ref`) |

Después, en **Actions → DB migrate → Run workflow** (rama `dev`). Crea las tablas, las reglas de acceso, los espacios de archivos y los datos de ejemplo. A partir de ahí se ejecuta solo cada vez que llega una migración nueva a `dev`.

## 3. Vercel: que la web hable con la base de datos

Vercel → proyecto `arca-marketplace` → **Settings → Environment Variables**. Marca solo **Preview** y **Development** (no Production):

| Nombre                                 | Dónde se saca (Supabase → Project Settings)           |
| -------------------------------------- | ----------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Project Settings → Data API → Project URL             |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | API Keys → Publishable key (`sb_publishable_…`)       |
| `SUPABASE_SECRET_KEY`                  | API Keys → Secret key (`sb_secret_…`), como Sensitive |

La publishable key puede verse en el navegador (la protegen las reglas RLS). La secret key salta esas reglas: solo vive en el servidor.

## 4. Supabase: direcciones de vuelta del login

Supabase → **Authentication → URL Configuration**:

- **Site URL** (pruebas; en producción será `https://glivik.com`, ver [dominio Glivik](dominio-glivik.md)): `https://arca-marketplace-git-dev-luis-projects-3c93bbd1.vercel.app`
- **Redirect URLs** (añadir las seis; `/auth/confirm` es la vuelta de los enlaces por correo y `/auth/callback` la de Google, GitHub y el cambio de correo):
  - `http://localhost:3000/auth/callback` y `http://localhost:3000/auth/confirm`
  - `https://arca-marketplace-git-dev-luis-projects-3c93bbd1.vercel.app/auth/callback` y `…/auth/confirm`
  - `https://arca-marketplace-*-luis-projects-3c93bbd1.vercel.app/auth/callback` y `…/auth/confirm` (previews de cada PR)

El **enlace mágico por email** funciona sin más pasos. El servidor de correo de prueba de Supabase solo envía unos pocos emails por hora; en la Fase 7 se conecta Resend.

## 5. Login con Google y GitHub (opcional ahora)

Se puede dejar para más tarde: el botón de cada proveedor solo aparece en `/login` cuando está activado en Supabase (la web lo comprueba cada pocos minutos).

- **GitHub:** GitHub → Settings → Developer settings → **OAuth Apps → New**. _Homepage URL_: la Site URL. _Authorization callback URL_: `https://<project-id>.supabase.co/auth/v1/callback`. Copia _Client ID_ y _Client secret_ en Supabase → Authentication → **Sign In / Providers → GitHub**.
- **Google:** Google Cloud Console → **APIs y servicios → Credenciales → ID de cliente OAuth** (aplicación web), con el mismo callback de Supabase como URI de redirección. Copia ID y secreto en Supabase → Providers → Google.

## 6. Hacerte administrador

Cuando te hayas registrado una vez en la web: Supabase → **SQL Editor** →

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'TU_EMAIL');
```

## Comprobar que todo funciona

- Actions → **DB migrate** en verde.
- Supabase → **Table Editor**: 10 categorías, 3 creadores de demostración y 20 artefactos.
- Supabase → **Advisors → Security**: sin avisos de tablas sin RLS.
