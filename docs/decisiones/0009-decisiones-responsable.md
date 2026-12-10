# ADR 0009 — Decisiones del responsable sobre D01–D07

- **Estado:** Aceptada (las marcadas «a validar» necesitan además al asesor o al abogado)
- **Fecha:** 2026-12-09
- **Decidido por:** el responsable del proyecto, en la conversación de trabajo del 9 de diciembre de 2026, respondiendo a preguntas cerradas con opciones.

## Contexto

La especificación V2.0 (sección 20, anexo J) deja siete decisiones al responsable (D01–D07). Hasta hoy el código las dejaba detrás de interruptores o con valores provisionales. Este documento recoge lo decidido y qué se aplica ya en el código.

## Decisiones

| #   | Tema                       | Decisión                                                                                                                                                         | Estado                                                            |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| D04 | Comisión                   | Glivik se queda el **20 %** de cada venta (sobre el precio sin IVA, ver ADR 0005).                                                                               | Aplicada                                                          |
| D04 | Licencias                  | Dos licencias: **personal** y **comercial**.                                                                                                                     | Ya estaba así                                                     |
| D04 | Actualizaciones            | Quien compra recibe **todas las versiones futuras** sin pagar más.                                                                                               | Ya estaba así (ventana vacía en ajustes)                          |
| D04 | Devoluciones               | Se renuncia al desistimiento al descargar, pero **se devuelve si el producto no funciona** o no hace lo que promete.                                             | Ya estaba así · a validar con el abogado (R6)                     |
| D05 | Territorio                 | Lanzamiento **solo en España**.                                                                                                                                  | Ya estaba así (país del creador ES)                               |
| D05 | Idiomas y moneda           | Web en **español e inglés**, precios **solo en euros**.                                                                                                          | Aplicada (el creador ya no elige dólares)                         |
| D05 | Presupuesto                | Sin decidir. Mientras tanto, solo planes gratuitos (ADR 0003).                                                                                                   | Pendiente                                                         |
| D03 | Quién vende                | **Glivik es la vendedora**: cobra, factura con IVA y paga al creador su parte.                                                                                   | Ya estaba así · a validar con el asesor fiscal (R7)               |
| D01 | Marca y entidad            | Por ahora el titular es **el responsable como persona física** (autónomo). Más adelante puede pasar a una sociedad. El nombre «Glivik» sigue sin comprobar (R8). | Decidida · faltan el alta de autónomo y los datos del aviso legal |
| D02 | Compatibilidad             | Se prueba en **Claude.ai web** y **Claude Code**, con los planes **Free** y **Pro** (cuatro combinaciones).                                                      | Aplicada                                                          |
| D06 | Soporte                    | Primera respuesta: **urgente 24 h, normal 72 h**. Por coherencia: alta 48 h y baja 5 días.                                                                       | Aplicada                                                          |
| D06 | Copias de seguridad        | **Copia diaria gratuita** (se pierde como mucho un día; los pagos se recuperan de Stripe).                                                                       | Aplicar al crear `arca-prod` (R5)                                 |
| D07 | Catálogo piloto            | El **responsable prepara los 3–5 primeros artefactos** antes de invitar a otros creadores.                                                                       | Pendiente de hacer (V13)                                          |
| —   | Categorías de alto riesgo  | **Salud, finanzas, legal y datos personales**: se publican con revisión reforzada y aviso visible de sus límites.                                                | Aplicada                                                          |
| —   | Ajustes de cuentas (A1–A5) | El responsable los hace con una guía paso a paso.                                                                                                                | [Guía](../runbooks/ajustes-de-cuentas.md)                         |

## D01: titular persona física (9/12/2026)

El responsable será, de momento, el titular de Glivik como persona física. Consecuencias:

- **Alta de autónomo** en Hacienda (modelo 036/037, con el epígrafe de la actividad) y en la Seguridad Social, antes de cobrar la primera venta real. El asesor fiscal (R7) confirma el epígrafe, el IVA (modelo 303) y el IRPF.
- **Aviso legal y privacidad:** el titular aparece con nombre y apellidos, NIF y domicilio (LSSI, art. 10; RGPD). Son datos públicos en la web: se rellenan solo cuando el responsable los facilite, y puede usar una dirección profesional en lugar de la de su casa.
- **Stripe:** la cuenta de la plataforma se da de alta como persona física / autónomo («individual») en España. Stripe puede pedir verificación adicional para una plataforma de pagos.
- **Contratos** (acuerdo del creador, términos) los firma el titular en nombre propio.
- Si más adelante se crea una sociedad, hay que cambiar el titular en Stripe, en los textos legales y en los contratos.

## Qué cambia en el código

- Migración `20261215000100_decisiones_responsable.sql`: comisión general 20 % (antes 15 %), las cuatro combinaciones de compatibilidad y los nuevos plazos de soporte.
- El formulario de precio solo ofrece euros; cualquier otra moneda se guarda como euros.
- La política de contenido prohibido tiene la lista de categorías de alto riesgo y la revisión del admin una comprobación más para ellas.
- Con combinaciones definidas, aprobar un artefacto exige registrar antes al menos una prueba de compatibilidad superada de esa versión (MOD-03).

## Lo que no cambia

- **Creadores Fundadores:** siguen al 0 % durante 90 días para los 50 primeros (ajustable en `/admin/ajustes`). La pregunta sobre la comisión no lo trató; si se quiere quitar, basta con poner su comisión al 20 % o el límite a 0.
- **Exigir compatibilidad para vender** sigue apagado en `/admin/compatibilidad`: se puede encender cuando haya pruebas registradas.
- La combinación **Claude Code · Free** se ha creado como se decidió. Si ese plan no da acceso a Claude Code, se desactiva en `/admin/compatibilidad`.
