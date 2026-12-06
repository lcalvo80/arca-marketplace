# Runbook — Rollback de un despliegue

Úsalo cuando producción falla tras un despliegue y hay que volver a la versión anterior **ya**.

## 1. Volver atrás en Vercel (segundos)

**Desde el panel:** Vercel → proyecto `arca-marketplace` → _Deployments_ → despliegue anterior de producción que funcionaba → menú ⋯ → **Instant Rollback**.

**Desde la terminal:**

```bash
vercel rollback               # vuelve al despliegue de producción anterior
vercel rollback <url-o-id>    # vuelve a un despliegue concreto
```

Tras un Instant Rollback, Vercel **deja de promocionar automáticamente** los nuevos despliegues de `main` hasta que se promocione uno a mano (`vercel promote <url>` o desde el panel). Así no vuelve a salir el fallo por accidente.

## 2. Comprobar

- `GET https://<dominio>/api/health` responde `status: ok` y el `commit` es el esperado.
- Revisa Sentry: los errores nuevos deben dejar de llegar.

## 3. Base de datos

El rollback de Vercel **no** deshace migraciones. Si el fallo viene de una migración:

1. No borres datos a mano.
2. Escribe una migración nueva que revierta el cambio (`supabase/migrations/`), en un PR a `dev`, y súbela a `main` por el flujo normal.

## 4. Arreglar y registrar

1. Abre un issue con la plantilla «Error»: qué pasó, desde cuándo y el despliegue afectado.
2. Arregla en una rama `fix/*` → PR a `dev` → `dev → main` con la aprobación del responsable.
3. Promociona el nuevo despliegue para reactivar la promoción automática.
