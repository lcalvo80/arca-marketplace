# ADR 0010 — La marca pasa a llamarse Glivik (glivik.com)

- **Estado:** Aceptada
- **Fecha:** 2026-12-10
- **Decidido por:** el responsable del proyecto, que compró el dominio `glivik.com` y pidió llevar a él la web y la marca.

## Contexto

El nombre de trabajo era «Arca». No había un dominio `.com` libre para ese nombre. El responsable buscó un nombre corto, tecnológico y con `.com` disponible, y eligió **Glivik**.

## Decisión

- Nombre de la marca: **Glivik** (en el logotipo, en mayúsculas: «GLIVIK»).
- Dominio principal: **https://glivik.com**. `www.glivik.com` redirige a `glivik.com` (308).
- Logotipo (adaptado del mock de marca que aportó el responsable el 10 de diciembre de 2026): tres piezas redondeadas apiladas, con la central delante y opaca, y la palabra «GLIVIK» en mayúsculas de trazo grueso. Las piezas van en signal (lima) sobre ink y en lagoon sobre fondos claros.
- Colores: se mantiene nuestra paleta (ink, paper, signal y lagoon, con sus tests de contraste). Del mock se adopta la imagen de marca, no sus colores.
- Tipografía: una sola familia, Inter. Titulares en Semibold o Bold con tracking ajustado; deja de usarse Bricolage Grotesque.
- Geometría del logo en `src/lib/brand-mark.ts` (copiada en `scripts/brand-assets.mjs`).
- El repositorio y el proyecto de Vercel conservan el nombre técnico `arca-marketplace`: no los ve nadie de fuera y cambiarlos rompe enlaces.
- Las migraciones ya aplicadas no se reescriben; la nueva `20261225000100_marca_glivik.sql` cambia lo que se ve en soporte.

## Pendiente

- **Comprobar la marca** «Glivik» en la OEPM y la EUIPO (clases 9, 35 y 42) antes del lanzamiento, y registrarla si está libre.
- La web de `glivik.com` sirve **producción** (rama `main`). Muestra la versión nueva solo después de la orden «publica en producción».
- Pasos manuales: [dominio Glivik](../runbooks/dominio-glivik.md).
