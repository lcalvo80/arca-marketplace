# Glivik · Manual de marca resumido

Versión viva y completa: página **`/brand`** de la app. Archivos: `public/brand/`. Para regenerar logos, PNG e iconos: `pnpm brand:assets` (la geometría del logo vive en `scripts/brand-assets.mjs` y en `src/components/brand/logo.tsx`).

## Logo

Un cofre abierto visto de frente que forma una «A» (dos trazos inclinados y la tapa horizontal) con una **chispa de cuatro puntas** que sale de dentro. Junto a él, «arca» en minúsculas, con el mismo trazo redondeado.

| Archivo                                                               | Uso                                           |
| --------------------------------------------------------------------- | --------------------------------------------- |
| `logo-horizontal.svg`                                                 | Principal, sobre fondos oscuros (chispa lima) |
| `logo-symbol.svg`                                                     | Solo el símbolo, sobre fondos oscuros         |
| `logo-mono-dark.svg`                                                  | Monocromo oscuro, para fondos claros          |
| `logo-mono-light.svg`                                                 | Monocromo claro, para fondos oscuros o fotos  |
| `icon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192/512.png` | Favicon e iconos de app                       |
| `logo-*-512/1024/2048.png`                                            | Versiones PNG                                 |
| `avatar.svg`, `avatar-400.png`                                        | Avatar de redes (símbolo sobre ink)           |

**Área de respeto:** alrededor del logo, como mínimo la altura de la chispa.
**Tamaño mínimo:** símbolo a 16 px; logo horizontal a 80 px de ancho.

**Usos incorrectos:** deformarlo o rotarlo; cambiar los colores fuera de esta guía; poner la chispa lima sobre fondo claro; añadir sombras, contornos o degradados; combinarlo con logos de Claude o Anthropic.

## Color

| Token                                                                             | Hex           | Uso                                                                |
| --------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------ |
| `ink`                                                                             | `#0B0B0F`     | Fondo oscuro principal; texto en claro                             |
| `paper`                                                                           | `#FAFAF7`     | Fondo claro; texto en oscuro                                       |
| `signal`                                                                          | `#C8F25A`     | Acento (CTA, chispa, highlights). Con moderación: un CTA por vista |
| `lagoon`                                                                          | `#0E5E5A`     | Secundario: badges, gráficos y enlaces en modo claro               |
| `stone-50…950`                                                                    | escala cálida | Superficies, bordes y texto secundario                             |
| `success` `#22C55E` · `warning` `#F59E0B` · `danger` `#EF4444` · `info` `#3B82F6` |               | Estados                                                            |

**Regla:** `signal` nunca como texto sobre fondo claro (1,2:1). Sobre `ink` sí (15,3:1). Los contrastes de texto se comprueban en `src/lib/brand.test.ts` (WCAG 2.2 AA, 4,5:1).

Modo oscuro por defecto; se respeta la preferencia del sistema y el usuario puede elegir (menú de tema o ⌘K).

## Tipografía

- **Titulares:** Bricolage Grotesque.
- **Texto e interfaz:** Inter.
- **Código y precios:** Geist Mono.

Se cargan con `next/font` (sin peticiones a Google desde el navegador).

## Forma

Radios de 12–16 px en tarjetas y píldora (999 px) en botones. Bordes de 1 px sutiles, sombras suaves y difusas. Degradado con grano solo en el hero. Iconos Lucide con trazo 1,5. Objetivos táctiles de 44 px como mínimo.

## Tono de voz

Experto pero cercano. Claro y directo: frases cortas y verbos de acción. Optimista con los pies en el suelo.

- ✅ «Pruébalo antes de comprar.»
- ❌ «Revoluciona tu productividad con IA de vanguardia.»

## Redes

Plantillas que se generan al vuelo en `/brand/social/<formato>` (admiten `?title=…&subtitle=…&eyebrow=…`):

`og` 1200×630 · `square` 1080×1080 · `portrait` 1080×1350 · `story` 1080×1920 · `x` 1200×675 · `linkedin` 1200×627 · `x-banner` 1500×500 · `linkedin-banner` 1584×396 · `avatar` 400×400.

## Aviso legal

«Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.» No usamos el logo de Claude ni de Anthropic, ni «Claude» en el nombre o el logo de Glivik.
