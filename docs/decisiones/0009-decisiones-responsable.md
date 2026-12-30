# ADR 0009 — Decisiones del responsable sobre D01–D07

- **Estado:** Aceptada (las marcadas «a validar» necesitan además al asesor o al abogado)
- **Fecha:** 2026-12-09
- **Decidido por:** el responsable del proyecto, en la conversación de trabajo del 9 de diciembre de 2026, respondiendo a preguntas cerradas con opciones.

## Contexto

La especificación V2.0 (sección 20, anexo J) deja siete decisiones al responsable (D01–D07). Hasta hoy el código las dejaba detrás de interruptores o con valores provisionales. Este documento recoge lo decidido y qué se aplica ya en el código.

## Decisiones

| #   | Tema                       | Decisión                                                                                                                                                                                         | Estado                                                                                |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| D04 | Comisión                   | Glivik se queda el **20 %** de cada venta (sobre el precio sin IVA, ver ADR 0005).                                                                                                               | Aplicada                                                                              |
| D04 | Licencias                  | Dos licencias: **personal** y **comercial**.                                                                                                                                                     | Ya estaba así                                                                         |
| D04 | Actualizaciones            | Quien compra recibe **todas las versiones futuras** sin pagar más.                                                                                                                               | Ya estaba así (ventana vacía en ajustes)                                              |
| D04 | Devoluciones               | Se renuncia al desistimiento al descargar, pero **se devuelve si el producto no funciona** o no hace lo que promete.                                                                             | Ya estaba así · a validar con el abogado (R6)                                         |
| D05 | Territorio                 | Lanzamiento **solo en España**.                                                                                                                                                                  | Ya estaba así (país del creador ES)                                                   |
| D05 | Idiomas y moneda           | Web en **español e inglés**, precios **solo en euros**.                                                                                                                                          | Aplicada (el creador ya no elige dólares)                                             |
| D05 | Presupuesto                | **0 € al mes** por ahora: solo planes gratuitos (ADR 0003). Ver consecuencias abajo.                                                                                                             | Decidida (9/12)                                                                       |
| D03 | Quién vende                | **Glivik es la vendedora**: cobra, factura con IVA y paga al creador su parte.                                                                                                                   | Ya estaba así · a validar con el asesor fiscal (R7)                                   |
| D01 | Marca y entidad            | Por ahora el titular es **el responsable como persona física**, sin alta de autónomo (decisión del 10/12). Más adelante puede pasar a una sociedad. El nombre «Glivik» sigue sin comprobar (R8). | Decidida · faltan los datos del aviso legal; el asesor (R7) confirma el encaje fiscal |
| D02 | Compatibilidad             | Se prueba en **Claude.ai web** y **Claude Code**, con los planes **Free** y **Pro** (cuatro combinaciones).                                                                                      | Aplicada                                                                              |
| D06 | Soporte                    | Primera respuesta: **urgente 24 h, normal 72 h**. Por coherencia: alta 48 h y baja 5 días.                                                                                                       | Aplicada                                                                              |
| D06 | Copias de seguridad        | **Copia diaria gratuita** (se pierde como mucho un día; los pagos se recuperan de Stripe).                                                                                                       | Aplicar al crear `arca-prod` (R5)                                                     |
| D07 | Catálogo piloto            | El **responsable prepara los 3–5 primeros artefactos** antes de invitar a otros creadores.                                                                                                       | Pendiente de hacer (V13)                                                              |
| D06 | Región de los datos        | Producción en la **UE, Frankfurt** (Supabase y funciones de Vercel).                                                                                                                             | Aplicar al crear `arca-prod` (R2)                                                     |
| D06 | Prueba de seguridad        | **Revisión de seguridad por el agente** (código, base de datos y permisos), gratuita, antes de publicar.                                                                                         | Pendiente de hacer                                                                    |
| —   | Reservas (PAY-04)          | **Sin reserva** al empezar: el creador cobra al momento y se recupera de Stripe si hay devolución o disputa. Se revisa al crecer.                                                                | Ya estaba así                                                                         |
| —   | Saldo negativo del creador | Si un creador debe dinero a Glivik, **se descuenta de sus próximas ventas**. Si no vuelve a vender, Glivik asume la pérdida.                                                                     | Pendiente de programar                                                                |
| D07 | Demanda y precio           | **Encuesta corta en la lista de espera** (qué buscan y cuánto pagarían).                                                                                                                         | Pendiente de programar                                                                |
| D07 | Catálogo piloto (cómo)     | El agente **propone ideas** y los artefactos se preparan juntos.                                                                                                                                 | En curso                                                                              |
| D01 | Nombre                     | Buscar **alternativas a «Glivik» con dominio .com barato**; el responsable elige.                                                                                                                | En curso (R8)                                                                         |
| —   | Categorías de alto riesgo  | **Salud, finanzas, legal y datos personales**: se publican con revisión reforzada y aviso visible de sus límites.                                                                                | Aplicada                                                                              |
| —   | Ajustes de cuentas (A1–A5) | El responsable los hace con una guía paso a paso.                                                                                                                                                | [Guía](../runbooks/ajustes-de-cuentas.md)                                             |

## Segunda ronda (9/12/2026): presupuesto, reservas, región y demanda

Respuestas del responsable a preguntas cerradas con opciones, en la misma conversación.

- **Presupuesto 0 €.** Consecuencia: con los planes gratuitos se puede preparar y probar todo, pero **no abrir a ventas reales**. Las condiciones del plan gratuito de Vercel (Hobby) solo permiten uso personal y no comercial, y el plan gratuito de Supabase pausa los proyectos sin actividad y no incluye copias gestionadas. Antes de la primera venta real hay que revisar esta decisión (D05).
- **Sin reservas** y **saldo negativo descontado de las ventas siguientes.** Hoy el libro ya refleja el saldo negativo del creador (V11); falta que la transferencia de la venta siguiente lo descuente.
- **Región UE (Frankfurt)** para `arca-prod`.
- **Seguridad:** revisión completa por el agente antes de publicar; un auditor externo queda para cuando haya presupuesto.
- **Demanda:** encuesta corta en la lista de espera.

## D01: titular persona física (9/12/2026)

El responsable será, de momento, el titular de Glivik como persona física. Consecuencias:

- ~~Alta de autónomo~~: **el responsable decide no darse de alta como autónomo (10/12/2026).** El asesor fiscal (R7) tiene que confirmar cómo declarar las ventas sin ese alta (IVA, modelo 303, IRPF) antes de cobrar la primera venta real.
- **Aviso legal y privacidad:** el titular aparece con nombre y apellidos, NIF y domicilio (LSSI, art. 10; RGPD). Son datos públicos en la web: se rellenan solo cuando el responsable los facilite, y puede usar una dirección profesional en lugar de la de su casa.
- **Stripe:** la cuenta de la plataforma se da de alta como persona física («individual») en España. Stripe puede pedir verificación adicional para una plataforma de pagos.
- **Contratos** (acuerdo del creador, términos) los firma el titular en nombre propio.
- Si más adelante se crea una sociedad, hay que cambiar el titular en Stripe, en los textos legales y en los contratos.

## Tercera ronda (17/12/2026): decisiones de la revisión del proyecto

Respuestas del responsable a las ocho decisiones abiertas de la revisión del 17/12 (numeradas D1–D8 en el [panel de seguimiento](https://claude.ai/artifact/XuoCnL3sD9gFXLL97RzCtU); no son las D01–D07 de la V2.0).

| #   | Pregunta                      | Decisión                                                                                                                          |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Qué es la «versión interna»   | El entorno `dev` con Stripe en **modo prueba**, sin dinero real. Desbloquea la Fase 1.                                            |
| D2  | Forma jurídica de quien vende | **Consultar antes al asesor fiscal** (alta de autónomo, sociedad o creador vendedor). Mientras, sigue el modelo de D01 de arriba. |
| D3  | Presupuesto                   | **0 € hasta abrir ventas**; se revisa al terminar la Fase 1.                                                                      |
| D4  | Trabajo sin fusionar          | **Fusionar ya el catálogo piloto**; el PR #65 (agente de contenido) queda para la Fase 3.                                         |
| D5  | Repositorio público o privado | **Público y protegido**: retirar la rama con datos personales y activar protección de ramas y Dependabot.                         |
| D6  | Qué es «lanzamiento global»   | **España, después la UE** (IVA por ventanilla única OSS) **y después el resto**.                                                  |
| D7  | Claves de Upstash y Stripe    | **Limitar ambas**: Upstash como «Sensitive» y una clave de Stripe solo con los permisos necesarios. Lo hace el responsable.       |
| D8  | Creadores Fundadores al 0 %   | **Se mantiene**: 0 % durante 90 días para los 50 primeros.                                                                        |

**Umbral de la prueba de portabilidad POR-01** (17/12/2026): GO si al menos 8 de las 10 muestras se reconstruyen bien en Claude web, ninguna falla en seguridad (caso C05) y el formato es repetible. Detalle en el [protocolo POR-01](../producto/portabilidad/protocolo-por-01.md).

## Cuarta ronda (29/12/2026): mejoras que no bloquean el lanzamiento

- **PR #65 (agente de contenido):** se fusiona ya en `dev`. Cambia la D4 del 17/12, que lo dejaba para la Fase 3.
- **POR-01:** el responsable solo conserva el GO del 22/12, sin detalle. Se archiva así y la compatibilidad de los productos piloto se demuestra con una [prueba corta](../producto/portabilidad/prueba-corta-compatibilidad.md).

## Qué cambia en el código

- Migración `20261215000100_decisiones_responsable.sql`: comisión general 20 % (antes 15 %), las cuatro combinaciones de compatibilidad y los nuevos plazos de soporte.
- El formulario de precio solo ofrece euros; cualquier otra moneda se guarda como euros.
- La política de contenido prohibido tiene la lista de categorías de alto riesgo y la revisión del admin una comprobación más para ellas.
- Con combinaciones definidas, aprobar un artefacto exige registrar antes al menos una prueba de compatibilidad superada de esa versión (MOD-03).

## Lo que no cambia

- **Creadores Fundadores:** siguen al 0 % durante 90 días para los 50 primeros (ajustable en `/admin/ajustes`). Confirmado el 17/12 (D8 de la tercera ronda). Si se quiere quitar más adelante, basta con poner su comisión al 20 % o el límite a 0.
- **Exigir compatibilidad para vender** sigue apagado en `/admin/compatibilidad`: se puede encender cuando haya pruebas registradas.
- La combinación **Claude Code · Free** se ha creado como se decidió. Si ese plan no da acceso a Claude Code, se desactiva en `/admin/compatibilidad`.
