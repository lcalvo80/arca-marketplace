# Cómo contribuir

## Ramas

| Rama                                   | Para qué                                            | Se despliega en                       |
| -------------------------------------- | --------------------------------------------------- | ------------------------------------- |
| `main`                                 | Producción                                          | Dominio principal (Vercel Production) |
| `dev`                                  | Integración y pre-producción. **Rama por defecto.** | Dominio fijo de `dev`                 |
| `feat/*`, `fix/*`, `chore/*`, `docs/*` | Una tarea                                           | URL de preview de cada PR             |

Nadie hace push directo a `main` ni a `dev`: todo entra por pull request (PR). Como GitHub Free no protege ramas privadas, el check `branch-guard` avisa en rojo si alguien lo hace.

## Flujo de cada tarea

```
dev ──► feat/<nombre-corto>  (trabajas aquí)
             │
             └─► PR hacia dev ─► CI en verde ─► squash merge en dev ─► borrar rama
```

1. Crea la rama desde `dev` actualizada: `git switch dev && git pull && git switch -c feat/mi-tarea`.
2. Commits con [Conventional Commits](https://www.conventionalcommits.org/es/): `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`.
3. Abre un PR hacia `dev` y rellena la plantilla (qué, por qué, cómo probar, capturas).
4. Espera al CI en verde. Si falla, se arregla; nunca se saltan las comprobaciones.
5. **Squash merge** en `dev` y borra la rama.
6. Comprueba el despliegue de `dev` en Vercel.

## Salida a producción (`dev → main`)

Solo cuando el responsable del producto lo pide expresamente («publica en producción»):

1. Sube la versión en `package.json` (SemVer) y añade la entrada en `CHANGELOG.md` (en un PR a `dev`).
2. Abre el PR `dev → main` con las notas de versión.
3. El responsable lo revisa y lo fusiona (esa es la aprobación).
4. El flujo `release.yml` crea la etiqueta `vX.Y.Z` y la GitHub Release; `db-migrate.yml` aplica las migraciones a producción.

## Reglas

- Nunca escribas secretos en el código ni en commits. Van en `.env.local` (local), en Vercel (despliegues) o en GitHub Secrets (CI).
- Los cambios de base de datos son migraciones SQL en `supabase/migrations/`, nunca cambios a mano en el panel.
- La documentación se escribe en español.
