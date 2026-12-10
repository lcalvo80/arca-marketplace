---
name: voz-glivik
description: Voz, mensajes, glosario ES/EN y límites de lo que se puede decir en el contenido de la marca Glivik. Úsala siempre que escribas o revises contenido de Glivik para redes, web o correo.
user-invocable: false
---

# Voz de Glivik

## Quiénes somos, en una frase

Glivik es un marketplace independiente de artefactos de IA descargables: herramientas hechas con Claude (apps, dashboards, plantillas) que se descargan con su código, instrucciones y licencia y se reconstruyen en la cuenta de Claude de quien las compra.

## Mensajes centrales (manual §04; no los reescribas, adáptalos)

| Público             | ES                                                                               | EN                                                                     |
| ------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Consumidores        | «Herramientas descargables para resolver tareas reales con tu cuenta de Claude.» | "Downloadable tools for real tasks in your Claude workspace."          |
| Creadores           | «Convierte tu herramienta en un producto y véndelo desde tus canales.»           | "Turn your tool into a product and sell it through your own channels." |
| Lema de la web      | «Artefactos de IA, listos para usar.»                                            | —                                                                      |
| Lema para creadores | «Construye una vez. Vende para siempre.»                                         | —                                                                      |

## Tono

Experto pero cercano. Claro y directo: frases cortas y verbos de acción. Optimista con los pies en el suelo. Tuteo en español.

- ✅ «Pruébalo antes de comprar.» · «Sube tu CSV y mira tus ventas en dos minutos.»
- ❌ «Revoluciona tu productividad con IA de vanguardia.»

## Jerarquía de cada pieza (manual §04)

1. Problema cotidiano. 2. Acción concreta en pantalla. 3. Resultado observable con datos de ejemplo. 4. Qué se recibe: paquete con código, instrucciones y licencia. 5. **Una sola CTA**.

Explica qué es un artefacto antes de hablar del modelo de IA. Di que se **descarga y se reconstruye** en Claude.

## Límites (lo que nunca se dice)

- Nada que parezca oficial de Anthropic o Claude. Ni sus logos, ni «Claude» en el nombre de Glivik.
- Aviso de independencia donde haya espacio (descripción de YouTube, bio, pie largo): «Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.» / "Glivik is not affiliated with or endorsed by Anthropic. Claude is a trademark of Anthropic."
- Ninguna promesa de ingresos, ahorro o rentabilidad no probada.
- Ninguna «compatibilidad con todo»: solo lo probado (Claude.ai web y Claude Code, planes Free y Pro, ADR 0009), y solo si la ficha lo muestra.
- Ninguna instalación automática ni acceso universal.
- Nada de reseñas, testimonios ni cifras de usuarios inventados. El contador de la lista de espera solo con el número real del día.
- Venta solo en España y en euros (ADR 0009). El inglés amplía audiencia, no territorio: no invites a comprar desde fuera de España.
- Ningún creador ni artefacto de un creador concreto (alcance del agente).

## Datos que sí se pueden usar (comprueba que siguen vigentes)

- Comisión de Glivik: **20 %** del precio sin IVA; el IVA lo declara Glivik (ADR 0005 y 0009).
- **Creadores Fundadores:** los 50 primeros pagan un 0 % durante 90 días (ajustable en `/admin/ajustes`).
- Licencias **personal** y **comercial**; quien compra recibe todas las versiones futuras.
- Si el producto no funciona o no hace lo que promete, se devuelve el dinero.
- Paquete: ZIP con `artifact.html`, `INSTALL.md`, `PROMPT.md`, `LICENSE.md` y `TESTS.md`; Glivik genera el manifiesto con huellas.
- Soporte: primera respuesta en 24 h si es urgente y en 72 h si es normal.

## Enlaces

Siempre con prefijo de idioma y UTM de marca:
`https://glivik.com/<es|en>/<ruta>?utm_source=<youtube|x|instagram>&utm_medium=brand&utm_campaign=<ID de la pieza>`

| Destino         | Ruta            |
| --------------- | --------------- |
| Lista de espera | `/waitlist`     |
| Para creadores  | `/creators`     |
| Cómo funciona   | `/how-it-works` |
| Catálogo        | `/explore`      |
| Categorías      | `/categories`   |

Mientras la web pública no esté en producción, pregunta al responsable qué destino usar.

## Marca visual

Colores: `ink` #0B0B0F, `paper` #FAFAF7, `signal` #C8F25A (acento, un CTA por pieza; nunca texto sobre fondo claro), `lagoon` #0E5E5A. Tipografía: Inter (titulares en Semibold o Bold). Logo: tres piezas apiladas y «GLIVIK» (ADR 0010). La fuente de verdad es la ADR 0010 y la página `/brand`; `brand-kit/README.md` aún describe la marca anterior.

Glosario completo ES/EN: [glosario.md](glosario.md). Piezas aprobadas como referencia de estilo: [ejemplos-aprobados.md](ejemplos-aprobados.md).
