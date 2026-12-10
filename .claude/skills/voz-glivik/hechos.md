# Hechos verificados de Glivik

Lo que la web y el producto hacen **de verdad**, con la fuente en el código o en los documentos. Es la primera parada para cualquier afirmación del contenido.

- Si un hecho no está aquí, búscalo en el código (`Grep`) o en los documentos antes de usarlo. Cuando lo confirmes, añádelo con su fuente y la fecha.
- Si el código y un documento no coinciden, manda lo que hace el código. Avisa al responsable.
- Antes de cada lote, comprueba de nuevo los hechos marcados ⚠: pueden cambiar con un ajuste o una decisión.

Última comprobación: 2026-12-10.

## Paquete y plantilla

| Hecho                                                                                                                                                                                                        | Fuente                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| La plantilla del paquete trae **7 archivos**: 5 obligatorios (`artifact.html`, `INSTALL.md`, `PROMPT.md`, `LICENSE.md`, `TESTS.md`), más un `manifest.json` de ejemplo y un `README.md` que se puede borrar. | `src/lib/package/template.ts` (`TEMPLATE_FILES`)                                                                          |
| Glivik genera el manifiesto con la huella de cada archivo al montar el paquete.                                                                                                                              | `src/lib/package/`                                                                                                        |
| La plantilla se descarga en `/plantilla-paquete.zip` sin cuenta, pero **el único enlace visible está en el editor del panel del creador**, que pide cuenta. `/creators` no enlaza la plantilla.              | `src/app/plantilla-paquete.zip/route.ts`; `PACKAGE_TEMPLATE_URL` en `src/app/[locale]/dashboard/artefactos/[id]/page.tsx` |

## Página para creadores (`/creators`)

| Hecho                                                                                                                                                                     | Fuente                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Botón principal: **«Empieza a vender»**, que lleva a `/onboarding/creador` (alta: crear cuenta y aceptar el acuerdo).                                                     | `messages/es.json` `creators.startCta`; `src/app/[locale]/creators/page.tsx` |
| Al lado hay una lista de espera: «¿Aún no es el momento?», con «Vender» ya marcado y el botón **«Avisadme»**.                                                             | `creators.notYet`; `WaitlistForm defaultRole="creator"`                      |
| «Cómo funciona», en 3 pasos: sube con portada, capturas e instrucciones → lo revisamos (seguridad y que haga lo que dice) → se publica y te damos un kit para anunciarlo. | `creators.s1`–`s3`                                                           |
| La sección «Comisión» y la línea de Fundadores leen el valor de la base de datos. Sin base de datos (local o producción sin Supabase) **no aparecen**.                    | `getPublicFees()` en `src/lib/growth/queries.ts`                             |
| El acuerdo del creador está marcado como «borrador pendiente de revisión legal» y solo existe en español.                                                                 | `creators.agreement`; `docs/pendientes.md` (C9)                              |
| La web guarda los UTM y la referencia al apuntarse a la lista o al darse de alta.                                                                                         | `pickAttribution` en `/creators` y `/waitlist`                               |

## Dinero

| Hecho                                                                                                                                                                                                                                                    | Fuente                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| ⚠ Comisión de Glivik: **20 %** de cada venta, sobre el precio sin IVA. Sin cuotas ni permanencia.                                                                                                                                                        | ADR 0009; `creators.feesText`; `/admin/ajustes`                                  |
| ⚠ **Creadores Fundadores:** los **50** primeros creadores pagan un **0 %** durante **90 días**.                                                                                                                                                          | ADR 0009; ajustes `founding_creator_limit` y `founding_period_days`              |
| La plaza de Fundador **se asigna sola al activar la cuenta de creador**, sin selección, por orden de llegada.                                                                                                                                            | `supabase/migrations/20261207000100_esquema_inicial.sql` (`is_founding_creator`) |
| Los 90 días **empiezan al activar la cuenta** (`creator_since`), no con la primera venta ni con la apertura. Quien se da de alta en G0 puede gastarlos antes de poder vender. **No empujes a activar la cuenta en G0 sin confirmación del responsable.** | `supabase/migrations/20261207000900_pagos.sql`                                   |
| ⚠ «Glivik cobra, factura con IVA y te paga tu parte»: depende de la decisión D03, pendiente de validar con el asesor fiscal (R7). No lo afirmes como firme hasta que esté validada.                                                                      | ADR 0009 (D03)                                                                   |

## Territorio, idiomas y fase

| Hecho                                                                                                                                                             | Fuente                                                                           |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Venta solo en España y en euros. País del creador: España.                                                                                                        | ADR 0009 (D05); `DEFAULT_CREATOR_COUNTRY = "es"` en `src/lib/stripe/accounts.ts` |
| La web está en español e inglés; el inglés amplía audiencia, no territorio.                                                                                       | ADR 0009; manual §03                                                             |
| ⚠ Fase actual: **G0**, con las compras apagadas. Solo investigación, contenido educativo, convocatoria y lista de espera.                                         | `docs/pendientes.md`; manual §02                                                 |
| ⚠ D07: el responsable prepara los 3–5 primeros artefactos **antes de invitar a otros creadores**. Una convocatoria abierta de creadores necesita su confirmación. | ADR 0009 (D07)                                                                   |
| ⚠ glivik.com sirve `main`. Lo nuevo solo se ve tras la orden «publica en producción». Antes de enlazar, pregunta si la página de destino ya está publicada.       | ADR 0010 (§Pendiente)                                                            |

## Lo que se recibe y la ayuda

| Hecho                                                                                                      | Fuente            |
| ---------------------------------------------------------------------------------------------------------- | ----------------- |
| Licencias **personal** y **comercial**, con certificado para cada comprador.                               | `creators.b4Text` |
| Quien compra recibe las versiones nuevas y, si lo pide, un aviso.                                          | `creators.b3Text` |
| La ficha enseña capturas y vídeo; el código solo lo recibe quien tiene licencia.                           | `creators.b2Text` |
| Soporte: primera respuesta en 24 h si es urgente y en 72 h si es normal.                                   | ADR 0009 (D06)    |
| Si el producto no funciona o no hace lo que promete, se devuelve el dinero (a validar con el abogado, R6). | ADR 0009 (D04)    |
