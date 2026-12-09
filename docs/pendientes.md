# Pendientes del proyecto

Revisión de la [especificación](SPEC.md) frente a lo construido (fases 0–8, PR #1–#19), hecha el 7 de diciembre de 2026. Aquí está **todo lo que falta**, en tres bloques: lo que se programa, lo que tiene que poner o decidir el responsable, y los ajustes de las cuentas. El estado de la lista de la Fase 8 sigue en [checklist-produccion.md](checklist-produccion.md).

Leyenda de prioridad: **P1** antes de publicar en producción · **P2** antes del lanzamiento público · **P3** mejora, cuando haya tiempo.

## 0. Alineación con la especificación V2.0 (manda desde el 8/12/2026)

La [especificación de lanzamiento V2.0](producto/especificacion-lanzamiento-v2.md) sustituye a `SPEC.md` como documento de desarrollo ([ADR 0008](decisiones/0008-especificacion-v2.md)). Esta tabla compara lo construido con sus requisitos y ordena el trabajo. Los bloques 1–3 de abajo siguen vigentes donde no choquen con este.

Leyenda: ✅ ya cumple · ◐ cumple en parte · ✗ falta · 🔒 depende de una decisión del responsable (D01–D07).

### Lo que ya está alineado

| Requisito      | Qué hay hoy                                                                                               |
| -------------- | --------------------------------------------------------------------------------------------------------- |
| PKG-03, MOD-02 | ◐ Subida de ZIP con análisis sin extraer: zip slip, enlaces, cifrado, ejecutables, bombas zip y secretos. |
| PKG-04         | ✅ Versiones SemVer con hash SHA-256, una versión actual, estados de la V2.0 e historial inmutable.       |
| LIB-02         | ✅ Descarga por URL firmada de 5 minutos, solo con derecho de acceso, y registro de descargas.            |
| ORD-01         | ◐ Renuncia al desistimiento registrada con fecha; falta la cotización con caducidad de 15 minutos.        |
| ORD-03, NEG-03 | ✅ Webhook firmado e idempotente (`stripe_events`): un evento repetido no duplica pedido ni acceso.       |
| PAY-01, PRO-03 | ◐ Comisión en puntos básicos y céntimos, congelada por pedido; falta el libro contable (ledger).          |
| CAT-02, CAT-03 | ✅ Catálogo con búsqueda sin acentos, filtros de categoría, precio y orden.                               |
| CAT-05, CAT-06 | ✅ Perfil público del creador sin datos privados; favoritos por usuario con RLS.                          |
| MOD-04, MOD-05 | ◐ Revisión manual y denuncias; faltan motivos de propiedad intelectual y retirada formal.                 |
| IAM-01, IAM-03 | ✅ Registro, sesión, RLS por usuario y E2E de acceso cruzado.                                             |
| SEC-03, TEC-04 | ✅ Cabeceras de seguridad, límites por IP, Sentry y PostHog con consentimiento.                           |

### Trabajo pendiente, por orden

| #   | Bloque                       | Requisitos                             | Qué hay que hacer                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Estado     |
| --- | ---------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| V1  | Catálogo y ficha             | PRO-04, CAT-01, CAT-04, SEC-02         | Categorías V2; navegación con Categorías, Cómo funciona y Ayuda; ficha con galería y vídeo, sin demo ejecutable; versión, requisitos y soporte visibles antes de comprar.                                                                                                                                                                                                                                                                                               | ✅         |
| V2  | Interruptor de compra        | POR-06, PAY-06, GATE-06                | `CHECKOUT_ENABLED` apagado por defecto: el pago se desactiva y la ficha dice «Próximamente»; lo gratuito sigue funcionando.                                                                                                                                                                                                                                                                                                                                             | ✅         |
| V3  | Paquete y manifiesto         | PKG-01, PKG-02, PKG-05, PKG-06         | Hecho: solo .zip con `artifact.html`, `INSTALL.md`, `PROMPT.md`, `LICENSE.md` y `TESTS.md`; Arca genera el `manifest.json` v1 (huella por archivo, dependencias, licencia) y un ZIP final reproducible; plantilla en `/plantilla-paquete.zip`. Pasa a V4: detectar bibliotecas no declaradas (PKG-05).                                                                                                                                                                  | ✅         |
| V4  | Límites y estados de versión | PKG-03, PKG-04, PKG-05, MOD-01, MOD-04 | Hecho: estados en revisión → aprobada/publicada → sustituida, más rechazada, en cuarentena y retirada, con transiciones controladas en la base de datos e historial inmutable (actor, motivo, fecha). Retirar la versión actual vuelve a la anterior; sin ninguna, el artefacto se archiva. Las bibliotecas de CDN sin declarar bloquean la subida. Queda para infraestructura: análisis asíncrono en un entorno aislado y bucket de cuarentena separado (MOD-01, SEC). | ✅         |
| V5  | Matriz de compatibilidad     | POR-02, POR-03, MOD-03                 | Tabla por versión × cliente de Claude × plan (probado, falla, sin probar, caducado); la ficha solo muestra «compatible» con evidencia.                                                                                                                                                                                                                                                                                                                                  | ✗          |
| V6  | Biblioteca e instalación     | LIB-01, LIB-03–LIB-06                  | Guía de instalación con prompt copiable; hash visible en la descarga; botones «Instalado correctamente / Necesito ayuda».                                                                                                                                                                                                                                                                                                                                               | ✗          |
| V7  | Cuenta                       | IAM-02, IAM-06                         | `/account/settings`: datos, idioma, correos, exportar datos y cerrar cuenta; suspensión desde el admin.                                                                                                                                                                                                                                                                                                                                                                 | ◐          |
| V8  | Ayuda y soporte              | SUP-02, SUP-03, VEN-06                 | Centro de ayuda `/help` y tickets comprador ↔ creador ↔ soporte con estados.                                                                                                                                                                                                                                                                                                                                                                                            | ◐          |
| V9  | Roles internos y MFA         | PRO-05, IAM-04                         | Roles moderador, soporte y finanzas; MFA obligatoria para ellos; un moderador no aprueba su propio producto.                                                                                                                                                                                                                                                                                                                                                            | ✗          |
| V10 | Cotización y consentimiento  | ORD-01, ORD-02, ORD-04                 | Cotización con precio congelado 15 minutos, consentimiento explícito y estados de pedido V2.                                                                                                                                                                                                                                                                                                                                                                            | 🔒 D03/D04 |
| V11 | Libro contable               | PAY-03, PAY-04, FIN-01                 | Asientos inmutables (venta, comisión, reembolso, disputa) separados del pago al creador.                                                                                                                                                                                                                                                                                                                                                                                | 🔒 D03     |
| V12 | Devoluciones y conformidad   | SUP-04, SUP-05                         | Política aprobada, reversión en el ledger y revocación de acceso futuro.                                                                                                                                                                                                                                                                                                                                                                                                | 🔒 D03/D04 |
| V13 | Catálogo piloto              | Doc. demos D01–D05, E01–E10            | Fichas y ZIP de los cinco productos cuando existan; escenarios E2E E01–E10.                                                                                                                                                                                                                                                                                                                                                                                             | 🔒 D02/D07 |
| V14 | Marketing                    | GTM-01–06; MKT-01–03 (estrategia)      | Landing de dos entradas (comprador/creador), enlaces compartibles del creador con UTM, kit de marketing del creador.                                                                                                                                                                                                                                                                                                                                                    | ◐          |
| V15 | Denunciar desde la ficha     | MOD-05, MOD-06                         | Botón «Denunciar» en la ficha (con motivo de propiedad intelectual) que crea un reporte para `/admin/reportes`. Hoy los reportes solo se ven en el admin.                                                                                                                                                                                                                                                                                                               | ✗          |

**Decisiones del responsable que bloquean partes de la V2.0** (sección 20 de la especificación): D01 marca y entidad · D02 compatibilidad (prueba de 10 muestras) · D03 fiscalidad y pagos · D04 oferta, licencias y comisión (la V2.0 propone 20 %) · D05 territorio y presupuesto · D06 seguridad y operaciones · D07 demanda.

## 1. Código (lo hace el agente, rama y PR a `dev`)

| #   | Tarea                                           | Prio | De dónde sale          | Qué falta hoy                                                                                                                                                                                                                                        |
| --- | ----------------------------------------------- | ---- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | ◐ E2E con sesiones reales                       | P1   | SPEC §11, checklist 1  | Hecho: trabajo `e2e-sesiones` con Supabase local; comprador (gratis, biblioteca, licencia, accesos), creador (acuerdo) y admin (rechazar, crear categoría). Falta: subir y enviar un artefacto y aprobarlo (necesita archivos en el almacenamiento). |
| C2  | E2E de compra con Stripe en modo test           | P1   | SPEC §8 y §11          | Compra completa y reembolso con Stripe CLI. **Necesita las claves test de Stripe (R1).**                                                                                                                                                             |
| C3  | ✅ Lighthouse en CI y arreglo de `e2e.yml`      | P1   | SPEC §3.5, checklist 2 | Lighthouse corre en el trabajo `e2e` sobre la app compilada (portada, Explorar, Creadores) y `e2e.yml` se ha retirado. Producción se mide con PageSpeed tras publicar.                                                                               |
| C4  | ✅ Reembolsos desde `/admin`                    | P1   | SPEC §7                | Hoy se reembolsa en el panel de Stripe y el webhook lo registra ([runbook](runbooks/reembolso-manual.md)). Falta el botón en el admin, con motivo y registro en la auditoría.                                                                        |
| C5  | ✅ Gestión de categorías en `/admin`            | P1   | SPEC §1 y §7           | Las 10 categorías iniciales llegan por migración a todos los entornos. Falta crear, renombrar (ES/EN), ordenar y ocultar desde el admin.                                                                                                             |
| C6  | ✅ Eventos de PostHog                           | P2   | Anexo B.6              | `share_clicked`, `waitlist_joined`, `creator_onboarded`, `artifact_published`, `checkout_started`, `purchase_completed`. Solo con consentimiento; los de servidor, sin datos personales.                                                             |
| C7  | ✅ Feed de novedades                            | P2   | Anexo B.6              | `/api/feed/new-artifacts.json` y RSS de artefactos aprobados, para herramientas de publicación en redes.                                                                                                                                             |
| C8  | Vercel Analytics y Speed Insights               | P2   | SPEC §2                | No están. Plan gratuito con límite mensual; comprobar que encaja en el [plan de costes](decisiones/0003-costes-minimos.md) y en la política de cookies.                                                                                              |
| C9  | Inglés en el panel del creador y en los correos | P2   | SPEC §10, ADR 0006     | Hoy están solo en español. Los textos legales en inglés, después de la revisión del abogado (R6). El admin puede seguir en español.                                                                                                                  |
| C10 | ✅ Navegación inferior en móvil                 | P3   | SPEC §4                | Hoy el móvil usa un menú lateral. La especificación pide barra inferior con objetivos ≥ 44 px.                                                                                                                                                       |
| C11 | ✅ View Transitions                             | P3   | SPEC §4                | Transiciones entre páginas, respetando `prefers-reduced-motion`.                                                                                                                                                                                     |
| C12 | ✅ Imagen OG de categoría                       | P3   | Anexo A.5              | Imagen lista en `/api/og/categoria/<slug>`. La usa la página de cada categoría (/categories/<slug>).                                                                                                                                                 |

## 2. Lo que tiene que poner o decidir el responsable

Ninguna clave se pega en el chat ni en el código: van a Vercel, Supabase o GitHub.

| #   | Qué                                                                     | Prio | Desbloquea                          | Guía                                                                |
| --- | ----------------------------------------------------------------------- | ---- | ----------------------------------- | ------------------------------------------------------------------- |
| R1  | Claves de Stripe en modo test (y Connect activado)                      | P1   | Pagos en `dev`, C2                  | [activar-stripe](runbooks/activar-stripe.md)                        |
| R2  | Proyecto Supabase `arca-prod` y sus secretos en GitHub                  | P1   | Publicar en producción              | [supabase](runbooks/supabase.md)                                    |
| R3  | Upstash Redis (gratis): dos variables en Vercel                         | P1   | Checklist 6                         | [ADR 0007](decisiones/0007-cabeceras-y-limites.md)                  |
| R4  | Sentry y PostHog (gratis, región UE) y sus alertas                      | P1   | Checklist 7                         | [activar-observabilidad](runbooks/activar-observabilidad.md)        |
| R5  | Plan de copias de `arca-prod` (Supabase Pro o copia semanal gratis)     | P1   | Checklist 8                         | [copias-de-seguridad](runbooks/copias-de-seguridad.md)              |
| R6  | Revisión del abogado: textos legales y condiciones de Anthropic         | P2   | Lanzamiento público                 | [checklist 10](checklist-produccion.md)                             |
| R7  | Asesor fiscal: IVA y papel de Arca como vendedor                        | P2   | Lanzamiento público                 | [ADR 0005](decisiones/0005-iva-y-comision.md)                       |
| R8  | Nombre y dominio: comprobar «Arca» (dominio, marcas, redes) y comprarlo | P2   | HSTS, correos, vista previa aislada | SPEC Anexo A.1, [ADR 0004](decisiones/0004-vista-previa-aislada.md) |
| R9  | Dominio separado para la vista previa (p. ej. `arca-usercontent.com`)   | P2   | Quitar la solución provisional      | [ADR 0004](decisiones/0004-vista-previa-aislada.md)                 |
| R10 | Resend con dominio verificado                                           | P2   | Envío real de correos               | [activar-correos](runbooks/activar-correos.md)                      |
| R11 | Login con Google y GitHub (opcional)                                    | P3   | Más formas de entrar                | [supabase §5](runbooks/supabase.md)                                 |
| R12 | Cuentas de redes, Discord y Product Hunt                                | P2   | Plan de lanzamiento                 | SPEC Anexo B                                                        |

## 3. Ajustes de cuentas y limpieza

| #   | Qué                                                                                               | Quién       |
| --- | ------------------------------------------------------------------------------------------------- | ----------- |
| A1  | GitHub: rama por defecto `dev` (hoy es `main`).                                                   | Responsable |
| A2  | GitHub: borrado automático de ramas al fusionar (hoy apagado). Borrar las 19 ramas ya fusionadas. | Responsable |
| A3  | GitHub: entorno `development` con sus secretos.                                                   | Responsable |
| A4  | Vercel: dominio fijo para `dev` y comprobar que la protección de despliegues está activa.         | Responsable |
| A5  | Stripe: un webhook por entorno (test en `dev`, live en producción).                               | Responsable |

## Decisiones ya tomadas que cambian la especificación

- **Rulesets de GitHub** (SPEC §3.2): no existen en repositorios privados del plan Free. Los sustituye `branch-guard.yml` ([ADR 0003](decisiones/0003-costes-minimos.md)).
- **Vista previa**: hasta tener dominio propio se usa la solución provisional de la [ADR 0004](decisiones/0004-vista-previa-aislada.md).
- **Pruebas de navegador**: corren en CI sobre la app compilada, no contra el despliegue de Vercel (ver C3).

## Orden propuesto

1. **C1, C4, C5**: no necesitan claves y cierran huecos del MVP.
2. **C3**: Lighthouse en CI.
3. Con R1: **C2**. Con R2–R5: publicar en producción (solo con la orden «publica en producción»).
4. Antes del lanzamiento público: **C6–C9** y R6–R10, R12.
5. Pulido: **C10–C12**.
