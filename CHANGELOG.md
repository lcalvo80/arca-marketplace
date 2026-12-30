# Changelog

Todos los cambios relevantes se documentan aquí. Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versiones [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Análisis de paquetes en un entorno aislado (MOD-01)

- Los ZIP que suben los creadores entran en un almacén de cuarentena y se analizan en una máquina desechable, sin red ni claves. Antes los abría la propia web.
- Una cuenta creadora ya no puede crear versiones ni cambiar un ZIP aprobado llamando a la API de Supabase: solo el servidor, y solo tras un análisis correcto.
- El análisis sigue aunque se cierre la página. Si falla, se reintenta cinco veces; un fallo nunca aprueba un paquete.
- La tarea `subidas` (cada hora) retoma lo pendiente y limpia la cuarentena. Decisión: [ADR 0011](docs/decisiones/0011-analisis-aislado.md).

### Correcciones de la auditoría del 30/12/2026 (C66)

- **Archivos aprobados (PKG-05, B-01):** el paquete, las imágenes y la demo que pasaron la revisión ya no se pueden sustituir ni borrar. Antes de cada descarga se comprueba que el archivo es exactamente el aprobado.
- **Datos (SEC, B-02, B-04, B-09):** el enlace de Claude de un producto de pago solo lo ve quien lo compra; el creador recibe el importe y el estado de sus ventas, sin datos de quien compra; la lista de espera y su encuesta solo se rellenan desde el servidor.
- **Devoluciones (SUP-05, B-03):** cada devolución se guarda antes de enviarla a Stripe y se puede reintentar sin pagarla dos veces. Las que quedan a medias salen en Admin → Contabilidad y la conciliación diaria las termina.
- **IVA y precio (PAY-06, B-06, B-07):** con claves reales no se vende sin `STRIPE_AUTOMATIC_TAX=1`. El precio mínimo sube de 1 € a 2 €, porque por debajo la comisión no cubre el coste de Stripe. Lo ya publicado no cambia.
- **Textos (F-01 a F-03):** las guías muestran tablas; los errores de biblioteca, cuenta, soporte, devoluciones, denuncias y recursos salen en el idioma de cada persona; Ventas enseña el estado real de cada venta y oculta los intentos sin pagar.
- **Uso (U-01 a U-10):** la barra de compra en móvil indica IVA, pago seguro y acceso para siempre; los pasos del editor solo llevan ✓ si están completos; al entrar se puede reenviar el enlace o corregir el correo, y se enlazan términos y privacidad; ventas en tarjetas en móvil; enlace para saltar al contenido.
- **Mantenimiento (F-06, F-07, B-08):** las redirecciones conservan el idioma, se retiran dos dependencias sin uso y hay pruebas nuevas de todo lo anterior (`supabase/tests/34_auditoria.sql`).

### Dependencias al día (C64)

- Un solo PR sustituye a los siete de Dependabot (#82 a #87 y #89): acciones de GitHub, `lucide-react`, `next-intl`, `posthog-js`, `@lhci/cli`, `@vitejs/plugin-react` y TypeScript 6.
- `minimatch` pasa a una versión sin el aviso de seguridad GHSA-p9q2-3w37-w9wr (solo afectaba a herramientas de desarrollo).

### Ensayo de recuperación con la versión real de Supabase (NFR-06)

- La primera copia diaria se creó bien, pero su ensayo falló: `arca-dev` usa una versión de Supabase más nueva que la del ensayo. Ahora la copia guarda esas versiones, el ensayo arranca con las mismas y una tabla interna vacía ya no lo impide. La CI prueba ese caso.

### Velocidad: respuesta inmediata y menos esperas (NFR)

- Todos los botones que esperan al servidor se desactivan al pulsarlos y muestran que están trabajando (`SubmitButton`). Favorito y avisos cambian al instante y vuelven atrás si no se guardan.
- Tras pagar, la página del pedido se comprueba sola durante dos minutos. Si la confirmación tarda más, lo explica y ofrece «Comprobar ahora».
- Menos consultas en cadena: la cuenta y los permisos se leen una vez por petición y a la vez; comprar, la guía de la biblioteca y el pago hacen en paralelo lo que no depende entre sí. Los permisos se siguen comprobando igual.
- El catálogo público repetido (fichas, portada, categorías, creadores y valoraciones) usa la caché compartida (`use cache: remote`): en Vercel la memoria no se conservaba entre visitas.
- Los filtros y el buscador ⌘K avisan mientras buscan, y la ficha tiene un hueco de carga con su forma.
- Al navegador solo viajan los textos que usa (`src/lib/i18n/client-messages.ts`, con una prueba que falla si falta o sobra un grupo).
- Los correos de compra salen después de responder a Stripe.
- Lighthouse mide también en móvil. De momento avisa, sin frenar los PR.

### Parar las ventas, piloto por invitación e indicadores (GTM-04, GTM-05, TST-05, ADM-01)

- **Admin → Ventas y piloto:** el admin detiene o reanuda las ventas al momento, con un motivo que queda en la auditoría y sin volver a desplegar. Lo ya comprado, lo gratuito, las devoluciones y el soporte siguen funcionando. Guía: [parar las ventas](docs/runbooks/parar-ventas.md).
- Piloto cerrado: con el interruptor activado, solo las personas invitadas por su correo compran, consiguen productos gratuitos o se hacen creadoras. Los dos interruptores están apagados: nada cambia hasta que se usen.
- La base de datos aplica las dos reglas, así que no se pueden saltar desde otra pestaña o con una cotización anterior.
- **Admin → Indicadores:** trabajo pendiente de cada área, dinero por mes sacado del libro contable, catálogo y actividad. Cada persona ve solo lo de su área. Los porcentajes dicen de cuántos casos salen y avisan si son pocos. El informe en CSV queda en la auditoría.
- Aún no hay margen real ni coste por cliente: Glivik no guarda lo que cobra Stripe por pago ni el gasto en promoción.

### Copia de seguridad diaria con ensayo de recuperación (NFR-06, D06)

- Nueva tarea **Copia diaria** en GitHub: copia cifrada de la base de datos y de los archivos de `arca-dev`, y restauración completa en un Supabase vacío que comprueba filas, libro contable, huellas de los paquetes y reglas de acceso.
- Para guardar las copias falta crear el secreto `BACKUP_PASSPHRASE` ([guía](docs/runbooks/copias-de-seguridad.md)). La copia de producción necesita un destino privado (R5).
- La CI prueba las copias en cada PR (`copias`).

### Conciliación a mano y servidores en Europa (PAY-05, D06)

- **Admin → Contabilidad:** botón «Conciliar ahora», que hace lo mismo que la tarea diaria.
- Las funciones de Vercel pasan de Estados Unidos (`iad1`) a Fráncfort (`fra1`), más cerca de la base de datos y de los compradores.
- Las fechas de la administración salen en hora de Madrid; antes salían en la del servidor (UTC). El menú de administración ocupa varias líneas en pantallas grandes en vez de esconder áreas.

### Mejoras que no bloquean el lanzamiento (C49–C52)

- Node 26 en el proyecto y en la CI, la misma versión que ya usaba Vercel.
- Índices para las 39 claves foráneas que Supabase señalaba, y una prueba que falla si una clave nueva no tiene el suyo.
- `docs/pendientes.md` es la única lista de tareas, con lo pendiente arriba y lo hecho en un historial. Se retira `docs/estado-proyecto.md`, y la guía del responsable y la checklist ya no repiten estados.
- Archivado el GO de POR-01 (sin detalle, no se conservó) y preparada la prueba corta de compatibilidad de los cinco productos piloto.
- La clave de avisos v2 de Stripe de pruebas ya no está en Production.

### Correos de compra, alta de cobros y aviso de seguridad (C47, C48)

- Arreglado: el servidor no podía leer pedidos, artefactos ni perfiles en Supabase, así que no salían la confirmación de compra (con la constancia de la renuncia al desistimiento, D04) ni el aviso de venta, y fallaba leer la cuenta de cobros del creador. Causa: desde 2026 Supabase no da permisos solos a las tablas nuevas. La migración `20261229000100_permisos_servidor.sql` concede solo lectura en esas tres tablas.
- Las pruebas ya imitan ese comportamiento (`supabase/tests/stubs.sql` y `auto_expose_new_tables = false`), y `29_permisos_servidor.sql` comprueba lo que el servidor lee y ejecuta. Antes concedían todo y tapaban el fallo.
- Seguridad: `domutils` pasa a la rama 4 corregida mediante `overrides`. Se quitan 6 avisos (2 altos) que bloqueaban el control `security` de todos los PR.

### Agente de contenido de marca (GTM-01, GTM-03)

- Nuevo agente `contenido-glivik` para Claude Code: prepara guiones, textos en español e inglés, diseños y vídeos de la marca Glivik para YouTube, X e Instagram, con el fin de atraer creadores y consumidores. No hace contenido para un creador ni un artefacto concreto (eso sigue en `/dashboard/promocion`).
- Nuevo agente `revisor-contenido`, de solo lectura: comprueba alcance, veracidad, avisos legales, marca y especificaciones de cada red antes de que el responsable apruebe.
- Seis habilidades en `.claude/skills/`: voz de Glivik (con glosario ES/EN), YouTube, X, Instagram, producción de vídeo y lista de revisión.
- Control automático al guardar (`scripts/contenido/validar.mjs`): largo de los posts de X, enlaces con UTM de marca, frases prohibidas, aviso de independencia, capítulos, texto alternativo, «datos de ejemplo» y subtítulos. Reglas con pruebas en `src/lib/contenido/`.
- Carpeta `contenido/` con plantillas y guía. Los vídeos y capturas no se suben a git. Investigación y configuración en `docs/producto/agente-contenido.md`.

### Agente de contenido: estrategia y comprobación de hechos (GTM-01, GTM-03)

- El agente `contenido-glivik` trabaja ahora como un equipo de marketing. Antes de escribir hace un diagnóstico (fase, decisiones abiertas, destino publicado) y un brief estratégico: etapa del embudo, insight, objeción, idea única, ángulo, 5 ganchos puntuados, prueba, CTA por fase, KPI e hipótesis. Al terminar se autoevalúa con nota mínima de 4.
- Nueva habilidad `estrategia-contenido` (con fórmulas de gancho) y hoja `hechos.md`: cada dato del producto comprobado contra el código, con su fuente. Corrige errores de la primera pieza: la plantilla trae 7 archivos (5 obligatorios), la CTA tiene que existir en la web y el plazo de Fundador empieza al activar la cuenta.
- El revisor suma dos bloques: eficacia de marketing y comprobación de hechos contra el código.
- El control automático exige el brief estratégico y la misma CTA en todas las redes, y bloquea hashtags con marcas ajenas. Las reglas nuevas tienen pruebas.

### Catálogo piloto publicado en staging (C39)

- Las cinco fichas D01–D05 están publicadas en la web de pruebas (arca-dev) con la cuenta creadora «Glivik Estudio»: paquete final montado por Glivik, captura de escritorio y captura móvil.
- Precios propuestos aprobados por el responsable para el piloto: 29 €, 19 €, 19 €, 9 € y gratis.
- Cuenta de cobros de Stripe en modo prueba conectada a «Glivik Estudio»: las cuatro de pago se pueden comprar con tarjetas de prueba.
- Compra de prueba real en staging (Trip Planner Studio, 9 €): pedido pagado, comisión de 1,80 €, transferencia al creador, licencia y asientos contables correctos.
- Falta registrar las pruebas de compatibilidad y grabar los vídeos.

### Estado al 22/12: GO de la prueba de portabilidad y ajustes de cuentas (C41, C46)

- C41: el responsable firma **GO** en la prueba POR-01 (reconstruir los paquetes con una cuenta limpia de Claude). Se desbloquea C39, la publicación de las fichas piloto en staging.
- Hechos los ajustes A1 (rama por defecto `dev`), A2 (ramas viejas borradas y borrado automático), A6 (detección de claves y Dependabot) y A9 (`CHECKOUT_ENABLED` retirada de producción), y R1 (nombre y descriptor de Glivik en Stripe).

### Prueba automática de compra con Stripe en modo prueba (C2, T21)

- Nueva prueba `e2e/compra-stripe.spec.ts`: un creador con cuenta conectada de prueba publica D01 a 29 €; un comprador paga con la tarjeta `4242` en la página real de Stripe; se comprueban el aviso de pago, la licencia, el importe y la comisión del 20 % (580 céntimos) con el pago dirigido al creador; después se reembolsa desde **/admin → Pedidos** y se comprueba que el acceso se pierde y que la transferencia al creador se revierte.
- En la CI corre solo si existe el secreto `E2E_STRIPE_SECRET_KEY` (clave de prueba); sin él, el paso se salta. Los avisos se leen de la API de Stripe y se firman en la propia prueba.
- Nueva variable `STRIPE_EVENT_SCOPE` (solo para pruebas): marca los pagos y hace que cada webhook atienda solo los suyos. Como la cuenta de prueba de Stripe es compartida, `dev` ignora los pagos de la CI y la CI los de `dev`. Las cuentas de creadores no llevan marca y se atienden igual.
- Guía de Stripe: la clave restringida necesita también **Transfers** (escritura); sin ella, el reembolso devuelve el dinero pero no recupera la parte del creador.
- La página de pago de Stripe sale con la marca de Glivik: el mismo logo claro que la cabecera de la web, el icono de app, fondo «paper», botón «ink», letra Inter y esquinas redondeadas; la portada del producto, si tiene; y junto al botón «Pagar», «Pagas a Glivik. Tendrás el acceso en tu biblioteca nada más pagar.». La factura en PDF, cuando se active, lleva el pie de Glivik. Nuevo logo `public/brand/logo-horizontal-light-*.png` (lo genera `pnpm brand:assets`). La ficha de la cuenta (nombre público, web, descriptor bancario, marca de recibos y alta de creadores) se cambia a mano en el panel de Stripe (guía «Marca de Glivik en Stripe»): hoy dice «Arca» y `www.arca.com`.
- Arreglo encontrado en la compra de prueba (C15, T20): en las versiones de prueba, al volver de Stripe se llegaba a «Entra en Glivik» en vez de al pedido. La web mandaba de vuelta a la dirección del despliegue concreto (`…-fzpivm3ag-…`), que para el navegador es otra web sin la sesión iniciada. Ahora usa la dirección estable de la rama (`…-git-dev-…`). En producción no cambia nada.

### Documentos y panel al día (C46)

- `docs/pendientes.md`, `docs/estado-proyecto.md`, `docs/checklist-produccion.md` y el panel de seguimiento reflejan lo comprobado el 21/12 en GitHub, Stripe y Vercel, y los PR #71–#75.
- Nuevas tareas del responsable: R29 (clave de Stripe solo para la CI, sin aprobación de reembolsos, para el PR #70), A8 (activar Vercel Analytics, opcional) y A9 (comprobar que `CHECKOUT_ENABLED` está apagado en Production antes de publicar). R26–R28, que solo estaban en el panel, pasan también al documento.
- C15 (compra de prueba con reembolso en `dev`) y R23 quedan como hechas.

### Vercel Analytics y Speed Insights (C8)

- Código listo para contar visitas por página y medir la velocidad real (Core Web Vitals). Queda apagado hasta activarlos en el panel de Vercel y poner `NEXT_PUBLIC_VERCEL_INSIGHTS=1` (runbook `activar-observabilidad`).
- Encendidos, solo se cargan si la persona acepta las cookies de medición, igual que PostHog. No instalan cookies y envían la dirección sin parámetros.
- Política de privacidad, de cookies y aviso de cookies actualizados (versión del 21/12/2026).
- La política de cookies nombraba `arca_consent` y `arca_locale`, pero la web usa `glivik_consent` y `glivik_locale` desde el cambio de marca. Ahora toma los nombres del código, con una prueba.

### Privacidad: disputas de pago (S7)

- El borrador de la política de privacidad explica qué datos del pedido se envían a Stripe y al banco cuando un comprador abre una disputa, y con qué base legal. Cierra en el borrador el hallazgo S7 de la revisión de seguridad; la base legal la confirma el abogado (R6, pregunta 15).

### Dependencias al día

- Versiones menores y parches: Next.js 16.5.3, Sentry 11.29, Supabase 2.121, Stripe 23.4, next-intl 4.17, PostHog 1.467, Radix 1.9, Playwright 1.66, Tailwind 4.3.5 y otras. Dependabot no las propone porque la rama por defecto sigue siendo `main` (A1).
- Sin cambios de versión mayor: TypeScript 7, `@types/node` 26 y `@lhci/cli` 0.18 se dejan para una tarea aparte.

### Registro de paquetes rechazados (C38)

- Cuando Glivik rechaza un paquete, ahora guarda su huella SHA-256, el nombre y tamaño del archivo, en qué paso se rechazó (análisis, formato o montaje) y los avisos. El archivo se sigue borrando. Completa el escenario E02 del documento de demos.
- Moderación ve los intentos rechazados en `/admin/revision/<id>`. Nadie puede cambiar ni borrar el registro desde la web, y si se borra el borrador el registro se conserva.
- Nueva migración `20261228000100_paquetes_rechazados.sql` con su prueba `28_paquetes_rechazados.sql`.

### Marca en las pruebas de disputa

- Las pruebas que se envían a Stripe y al banco en una disputa (SUP-05) decían «Arca marketplace». Ahora usan el nombre del sitio (`siteConfig.name`, «Glivik»). Una prueba impide que vuelva la marca antigua.

### Comprobación de tareas programadas (T15)

- El análisis semanal de CodeQL y las actualizaciones de Dependabot no se han ejecutado nunca: GitHub los lee de la rama por defecto, que sigue siendo `main` (vacía). Se arregla con A1 (rama por defecto `dev`), que pasa a prioridad P1.
- Las tres tareas programadas de Vercel no se ejecutan en ningún entorno: Producción sirve un despliegue del 6/12 sin ellas y Preview las crea apagadas. Nuevo ajuste opcional A7 para activarlas en `dev`.
- Nuevo ajuste A6: activar la detección de claves y el bloqueo al subirlas, gratis en repositorios públicos y hoy apagados.
- C39 (fichas piloto en staging) queda para después del GO de POR-01 y antes de la prueba con usuarios.

### Prueba de portabilidad POR-01 preparada

- Cinco muestras nuevas, solo para la prueba y no a la venta: Calculadora (M06), Gráfico de barras (M07), Tres en raya (M08), Inscripciones (M09) y Editor de notas (M10). Con D01–D05 suman las 10 que pide POR-01 (calculadora, dashboard, simulador, gestor, visualización, juego, formulario, editor y datos CSV).
- Cada muestra tiene su paquete completo (`INSTALL.md`, `PROMPT.md`, `TESTS.md`…), ES/EN, ejemplo, exportación e importación, y pasa las mismas pruebas automáticas que las demos: casos M06-01…M10-05, comunes y accesibilidad (`pnpm demos:test`), y la validación de subida (`pnpm test`).
- Protocolo paso a paso y plantilla de resultados en `docs/producto/portabilidad/`: congelar huellas, cuenta limpia, reconstrucción, qué registrar, denominador bruto sobre las 10 y decisión GO/NO-GO. El umbral de GO lo fijó el responsable el 17/12: al menos 8 de 10 en Claude web y ningún fallo de seguridad.

### Encuesta corta en la lista de espera (C27)

- Al apuntarse a la lista de espera aparece una encuesta voluntaria de tres preguntas: qué tipo de herramientas interesan (las siete categorías del catálogo inicial), cuánto pagaría por una y qué herramienta le gustaría encontrar. Se puede saltar.
- Es anónima: la tabla `waitlist_survey` no guarda correo, cuenta ni IP, así que las respuestas no se pueden unir a la lista de espera. Cualquiera puede responder (con límite de envíos) y nadie las lee desde la web.
- El admin ve el resumen en `/admin/encuesta`: recuentos y porcentajes por precio, categoría e interés, y los 30 comentarios más recientes.
- La política de privacidad lo explica (versión del 17/12/2026).

### Catálogo piloto: cinco artefactos demo D01–D05 (V13)

- Construidos los cinco productos del documento de demos, cada uno en un solo `artifact.html` que funciona sin conexión: Project Control Studio (D01), Automation ROI Lab (D02), CSV Insight Studio (D03), Trip Planner Studio (D04) y Quiz Studio (D05).
- Todos tienen ES/EN, datos de ejemplo, exportación e importación JSON validada (schemaVersion 1), reinicio con confirmación, diseño para 390 y 1440 px y ninguna petición de red.
- Cada paquete trae `INSTALL.md`, `PROMPT.md`, `LICENSE.md`, `TESTS.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, `manifest.json` y ejemplos. `pnpm demos:zip` genera los ZIP y sus huellas SHA-256.
- Pruebas automáticas: los 25 casos D01-01…D05-05 y los comunes C01, C03, C04 y C05 más accesibilidad (axe), en escritorio y móvil (`pnpm demos:test`); y los cinco paquetes pasan la validación de subida de Glivik (`pnpm test`).
- Escenarios del marketplace E01–E10 del documento de demos con los cinco ZIP reales (`e2e/catalogo-piloto.spec.ts`, en CI dentro de `e2e-sesiones`): alta y envío a revisión, rechazo de paquetes con `../` o sin `TESTS.md`, catálogo con búsqueda y filtros, compra y devolución con avisos de Stripe firmados en local, gratis, descarga segura, versión 1.0.1 y fichas sin HTML ejecutable. Todos pasan salvo E07, que es manual.
- Encontrado: los paquetes rechazados no dejan registro de huella ni motivo (lo pide E02). Queda como tarea C38.
- Pendiente: reconstrucción en Claude con otra cuenta (C02 y E07), compra real (C2), aprobación legal de la licencia, captura móvil y vídeo, y publicación de las fichas en staging (C39).

### Alta de creador en inglés (C9)

- `/en/onboarding/creador` sale entera en inglés: ventajas, resumen del acuerdo, comisión con el formato del idioma, errores y botones. Con esto, C9 queda completa.
- El acuerdo completo sigue solo en español, como el resto de textos legales; el enlace lo indica. Su traducción se hará cuando el abogado apruebe la versión española (R6).

### Enlace de acceso que funciona en cualquier navegador (IAM-01)

- El enlace del correo de acceso ya no depende del navegador en el que se pidió: vuelve por `/auth/confirm` con un `token_hash` que comprueba Supabase. Google y GitHub siguen volviendo por `/auth/callback`.
- Si el enlace ya se usó pero el navegador tiene sesión, se entra sin mostrar error.

### Nueva marca: Glivik (D01, ADR 0010)

- Arca pasa a llamarse **Glivik**, con dominio `glivik.com`. Textos, correos, documentos legales, plantillas de acceso y metadatos usan el nuevo nombre.
- Logotipo nuevo, adaptado del mock de marca: tres piezas apiladas (lima sobre oscuro, laguna sobre claro) y «GLIVIK» en mayúsculas. Se regeneran iconos, favicon, imágenes para redes y el distintivo «Disponible en Glivik».
- Los titulares pasan a Inter (Semibold y Bold), la misma familia que el texto. Los colores no cambian.
- El remitente de los mensajes de soporte pasa a «Soporte de Glivik» (migración nueva; las antiguas no se tocan).
- Las descargas (exportación de datos, conciliación, kit de perfil) y la cookie de consentimiento usan el prefijo `glivik`. Quien ya eligió sus cookies verá el aviso una vez más.

### Revisión de seguridad antes de publicar (C26, D06)

- **Corregido:** el contenido del paquete de un artefacto de pago (guías PROMPT.md y TESTS.md, instrucciones, manifiesto y ruta del ZIP) se podía leer sin cuenta por la API pública. Ahora solo lo ven el creador, moderación y quien lo compró.
- Los visitantes sin cuenta ya no pueden llamar a las funciones de administración.
- Informe completo en `docs/revision-seguridad-2026-12.md`.

### Saldo negativo del creador tras una disputa perdida (C25, PAY-04)

- Al perder una disputa, Arca recupera del creador su parte de esa venta (en proporción a lo disputado). Antes el libro lo anotaba como deuda, pero no se le pedía a Stripe.
- Si la cuenta del creador no tiene saldo, se queda en negativo y Stripe lo descuenta de sus próximas ventas. No hay reservas (ADR 0009).
- Si Stripe repite el aviso, no se recupera dos veces. Lo recuperado queda en el libro y en la auditoría, y la conciliación diaria lo cuadra con Stripe.

### Textos legales: desistimiento, garantía y acuerdo del creador (D03, D04, SUP-04)

- El correo de compra confirma lo que aceptó el comprador: la fecha en que pidió el acceso inmediato y perdió el desistimiento, las versiones de los términos y de la política de reembolsos y que conserva la garantía legal. En español y en inglés.
- La política de reembolsos ya no limita las reclamaciones a 14 días: garantía legal de 2 años, con arreglo, rebaja o devolución.
- El acuerdo del creador dice que Arca vende en nombre propio y por cuenta del creador, cómo se reparte cada venta, la autofacturación, la licencia a Arca y a los compradores, la garantía del creador, el preaviso de 15 días y cómo se ordenan los artefactos.
- Los términos de uso se ajustan a lo anterior. Los tres textos pasan a la versión del 2026-12-09.
- Nuevo documento con las preguntas para el abogado y el asesor fiscal: `docs/producto/preguntas-abogado-asesor.md`.

### Cierre de meses del libro contable (PAY-03)

- Admin → Contabilidad → «Cierre de meses»: finanzas cierra cada mes terminado, en orden, cuando no quedan ajustes por decidir ni incidencias de conciliación de ese mes. Se guarda una foto de los movimientos y de los saldos.
- Un mes cerrado no se reabre ni admite asientos con su fecha: lo que llega tarde se anota en el mes abierto. El cierre queda en la auditoría.

### Pruebas de las disputas (SUP-05)

- Cuando un banco abre una disputa, Arca deja en Stripe un borrador de pruebas con lo que consta del pedido: producto, fecha, textos aceptados, acceso inmediato, descargas y devoluciones. No se envía solo.
- Admin → Disputas: disputas pendientes ordenadas por fecha límite, aviso si vencen en menos de 3 días, vista de las pruebas y envío único tras marcar que se han revisado (queda en la auditoría).
- Si Stripe no acepta el borrador, se avisa a Sentry (área `stripe-dispute-evidence`). Guía: `docs/runbooks/disputas.md`.

### Avisos de cambios de permisos y verificación para los cobros (IAM-04)

- Al conceder o retirar un rol interno, la persona afectada y todos los admins reciben un correo (en su idioma). También al exigir o dejar de exigir la verificación en dos pasos al equipo.
- Si un creador tiene la verificación en dos pasos activada, Arca se la pide antes de abrir su alta o su panel de cobros en Stripe.

### Conciliación diaria con Stripe (PAY-05, ORD-04)

- Cada día, una tarea compara los cobros, devoluciones, transferencias al creador, disputas y transferencias a tu banco de Stripe con los pedidos y el libro contable. Solo lee de Stripe y nunca corrige saldos: cada diferencia es una incidencia.
- Antes, recupera los pagos atascados: si Stripe cobró y el aviso no llegó, confirma el pedido (acceso, libro y correos) y deja constancia; si la sesión caducó, caduca el pedido.
- Admin → Contabilidad → «Conciliación con Stripe»: incidencias en espera (menos de 24 h) y abiertas, «Me la quedo», cierre con evidencia obligatoria (queda en la auditoría) e informe CSV.
- Repetir la tarea no duplica nada, y lo que ya cuadra al volver a conciliar se resuelve solo. Si quedan incidencias abiertas, avisa a Sentry (área `reconciliation`).

### Alertas de errores (R4)

- Admin → Ajustes → «Alertas de errores»: botón para enviar a Sentry un error de prueba y comprobar que el aviso llega por correo.
- La guía de observabilidad detalla las tres reglas de alerta (dinero al momento, errores nuevos y picos) y qué hacer con cada tipo de error.
- Un test comprueba que cada tipo de error del código tiene su alerta documentada.

### Panel del creador en inglés (C9)

- Todo el panel del creador (`/en/dashboard`: artefactos, versiones, kit de lanzamiento, ventas, cobros y promoción) está en inglés, con importes, fechas y meses en el formato del idioma.
- Los errores de los formularios y los avisos del análisis de archivos también salen en inglés. Los textos para redes del kit y de Promoción se generan en el idioma del panel.
- El alta de creador siguió en español hasta el cambio «Alta de creador en inglés (C9)».

### Correos en el idioma de cada cuenta (C9)

- Todos los correos (bienvenida, compra, venta, revisión, versión nueva, resumen semanal, soporte, denuncias, recursos y avisos de suspensión) salen en inglés a quien tiene la cuenta en inglés, con enlaces a `/en`. Quien no tiene cuenta los recibe en español.

### Recurso de moderación y aviso a compradores (MOD-05, MOD-06)

- Recurso formal en `/recurso/<id>`: el creador recurre una denuncia resuelta contra su producto y quien denunció una descartada, durante seis meses. Un recurso por persona, con acuse y respuesta en 72 horas.
- Lo decide otra persona del equipo, nunca quien tomó la decisión ni el creador. Si gana el creador, se levanta la suspensión; si gana quien denunció, la denuncia vuelve a revisión.
- Al suspender un producto, quienes lo tienen reciben un aviso por correo (sin saber quién denunció), con la recomendación de dejar de usarlo si el motivo es de seguridad y el recordatorio de que pueden pedir una devolución.
- Los correos de decisión enlazan al recurso; «Mis denuncias» también.

### Devoluciones, desistimiento y conformidad (SUP-04, SUP-05)

- Desde el pedido, quien compró pide una devolución eligiendo el motivo (no recibido, no funciona como se describe, no es compatible, desistimiento u otro). Se guarda si consintió el acceso inmediato y si está dentro de los 14 días, y se abre un caso de soporte como acuse, con respuesta en 72 horas.
- Si no consintió el acceso inmediato y está en plazo, el acuse le confirma que su desistimiento es válido. Haber descargado no impide pedir una devolución si el producto no funciona.
- `/admin/devoluciones` (soporte y finanzas): soporte corrige o rechaza con motivo (y el rechazo indica cómo reclamar); finanzas aprueba rebaja del precio (devolución parcial), resolución o desistimiento. Nunca se devuelve más de lo cobrado.
- Las devoluciones parciales se envían a Stripe con una clave propia, recuperan del creador solo su parte y se anotan en el libro en proporción (IVA, comisión y parte del creador). Una rebaja conserva el acceso; la devolución total lo retira.
- Si Stripe rechaza la devolución, la solicitud vuelve a quedar pendiente y el pedido sigue pagado.
- Las disputas guardan la fecha límite para enviar pruebas.

### Libro contable (PAY-03, PAY-04, FIN-01)

- Cada cobro, comisión, IVA, transferencia al creador, reembolso y disputa queda anotado en un libro de solo anotación: los asientos cuadran siempre y nada se edita ni se borra. Un aviso repetido de Stripe no duplica asientos.
- Disputas (contracargos): el pedido pasa a «En reclamación»; si se pierde, se compensa la venta y se retira el acceso; si se gana, vuelve a «Pagado». Hay que añadir `charge.dispute.created` y `charge.dispute.closed` al webhook de Stripe.
- `/admin/contabilidad` (finanzas): saldos por cuenta, aviso si el libro no cuadra, últimos asientos y ajustes manuales con doble aprobación (quien propone no aprueba).
- En «Cobros», el creador ve el saldo de sus ventas: su parte, lo transferido, devoluciones, ajustes y lo pendiente. Sin prometer fechas de llegada al banco.
- Los pedidos pagados o reembolsados anteriores se anotan al aplicar la migración.

### Cotización, resumen y estados del pedido (ORD-01, ORD-02, ORD-04)

- La página de compra pide al servidor una cotización que mantiene el precio, la versión y la licencia 15 minutos. Lo que envía el navegador no cambia el precio; si caduca o cambia, se muestra el nuevo antes de cobrar.
- Resumen antes de pagar: vendedor (Arca), versión, dónde está probado, total con IVA, entrega, garantía y plazos de soporte. El botón dice «Comprar y pagar {importe}».
- El pedido guarda qué versión de los términos y de la política de reembolsos se aceptó, y cuándo.
- Pulsar dos veces o pagar desde otra pestaña continúa el mismo pedido y la misma sesión de Stripe: no hay doble cargo.
- Estados nuevos: en proceso (pago diferido), caducado, fallido, falta confirmar, cancelado, reembolso en trámite y en reclamación. Un pago que llega tarde sobre una sesión caducada se respeta. Desde el pedido se puede volver a intentar el pago.

### Errores legibles en Sentry (NFR-04)

- Al construir en Vercel se suben a Sentry los mapas del código, así los errores muestran el archivo y la línea reales. Solo con `SENTRY_AUTH_TOKEN`; los mapas no se publican en la web.

### PostHog solo mide lo declarado (SEC-05)

- PostHog activado en dev y producción con un proyecto de la UE.
- Se apagan en el código las capturas que PostHog enciende por defecto (clics sin efecto, mapas de calor, velocidad de carga y errores), que la política de cookies no menciona.

### Titular persona física (D01)

- De momento el titular de Arca es el responsable como persona física (autónomo). El aviso legal pide nombre y apellidos en lugar de razón social y ya no pide datos registrales.

### Decisiones del responsable D01–D07 (ADR 0009)

- Comisión general del 20 % (antes 15 %). Los Creadores Fundadores siguen como estaban.
- Compatibilidad: se prueban Claude.ai web y Claude Code con los planes Free y Pro. Para aprobar un artefacto hay que registrar antes una prueba superada.
- Soporte: primera respuesta en 24 h (urgente), 48 h (alta), 72 h (normal) y 5 días (baja).
- Solo euros: el creador ya no puede poner el precio en dólares.
- Categorías de alto riesgo (salud, finanzas, legal y datos personales) en la política de contenido prohibido y en la revisión del admin.
- Guía paso a paso de los ajustes de GitHub, Vercel y Stripe (A1–A5).

### Prueba de publicación de principio a fin (C1)

- Nueva prueba E2E con sesiones reales: el creador abre un borrador, sube el paquete y la portada al almacenamiento, rellena los detalles y lo envía a revisión; el admin lo aprueba y la ficha se ve sin sesión.

### Marketing: dos entradas y promoción del creador (V14; GTM-01, GTM-03)

- La portada tiene dos entradas claras: «Busco herramientas» (catálogo) y «Creo con IA» (página para creadores).
- Nueva página **Promoción** en el panel del creador: genera un enlace distinto por canal (X, LinkedIn, Instagram, YouTube, TikTok, newsletter, web o comunidad) con UTM y campaña opcional, para saber de dónde llegan las visitas sin cookies.
- Kit de perfil: tarjeta del perfil descargable, textos para X y LinkedIn sin promesas de ingresos, e insignia «Disponible en Arca» con su código HTML y Markdown.

### Denuncias y contenido prohibido (V15; MOD-05, MOD-06)

- «Denunciar este producto» en la ficha abre un formulario público (con o sin cuenta): motivo (incluidos derechos de autor y marca), qué pasa, enlace de prueba y, sin cuenta, un correo. Devuelve un número de denuncia y envía un acuse por correo.
- Al denunciar se guarda la versión a la venta y la huella de su paquete. Código dañino, datos personales y contenido ilegal se marcan como urgentes.
- En Administración → Denuncias: urgentes primero, versión y prueba visibles, decisión con motivo obligatorio, suspensión cautelar del producto (sale del catálogo y no se puede comprar; quien lo compró lo conserva) y botón para levantarla. Todo queda en la auditoría.
- Correos de decisión a quien denunció y, si se actúa, al creador, sin decirle quién denunció, con la vía para pedir una nueva revisión.
- «Mis denuncias» en la página de casos de la cuenta.
- Nueva política pública de contenido prohibido, enlazada desde los términos, el acuerdo del creador, el aviso legal y el formulario.

### Stripe: país del creador y botón del panel (VEN-01)

- El alta de cobros envía el país del creador (`identity.country`, España por defecto según D05): Stripe lo exige antes de la configuración _recipient_.
- «Abrir mi panel de Stripe» solo aparece cuando el creador ha terminado el alta; antes Stripe rechaza el enlace.

### Stripe: Accounts v2, eventos v2 y facturas (VEN-01, PAY-06)

- Las cuentas de cobro de los creadores se crean con **Accounts v2**: solo reciben transferencias, panel Express y Arca asume comisiones y saldos negativos. El estado «puede cobrar» sale de la capacidad `stripe_transfers`, también para cuentas antiguas.
- Nuevo destino de eventos v2 (`/api/webhooks/stripe-v2`, secreto `STRIPE_V2_WEBHOOK_SECRET`) que vuelve a leer la cuenta cuando Stripe avisa de un cambio.
- El panel Express del creador se abre con un enlace de cuenta v2.
- Interruptor `STRIPE_INVOICE_CREATION` para que Checkout emita factura en PDF (apagado hasta D03).
- Todas las sesiones de pago llevan la etiqueta `integration_identifier`.
- Guía de activación de Stripe al día: clave restringida, Connect como marketplace, destino v2 y aviso de que Stripe Tax sin registros cobra 0 €.

### Añadido

- Equipo interno y verificación en dos pasos de la V2.0 (V9; PRO-05, IAM-04):
  - Roles moderación, soporte y finanzas, que se suman a comprador o creador. Los concede el admin en Usuarios → Equipo interno, con caducidad opcional; nadie se cambia sus propios roles y todo queda en la auditoría.
  - Cada rol solo entra en su área de la administración (moderación: revisión, reportes y compatibilidad; soporte: casos; finanzas: pedidos y reembolsos) y solo ve esos enlaces. La base de datos lo comprueba en cada acción.
  - Nadie revisa ni aprueba un producto propio, tampoco el admin.
  - Página «Seguridad» en la cuenta para activar la verificación en dos pasos con una app de autenticación.
  - Interruptor en Ajustes para exigirla al equipo; solo se activa desde una sesión ya verificada para no quedarse fuera. Con ella exigida, quien no la tiene no entra en la administración.

- Ayuda y soporte de la V2.0 (V8; SUP-02, SUP-03, VEN-06):
  - La ayuda (`/help`) tiene un formulario de contacto: sin cuenta pide el correo y da un número de caso; con cuenta lleva a «Mis casos de soporte». Explica cómo avisar de un problema de seguridad (entra con prioridad alta).
  - `/account/tickets`: los casos de la persona con su hilo de mensajes. Se pueden abrir con contexto desde la guía de instalación («Necesito ayuda») y desde cada pedido. Solo se enlazan productos y pedidos propios.
  - Bandeja de soporte en `/admin/soporte`: estado, prioridad, asignación, notas internas que nadie más ve y plazos de respuesta. Los plazos (urgente 4 h, alta 24 h, normal 48 h, baja 5 días) son una propuesta pendiente de D06.
  - Soporte puede compartir un caso con el creador del producto, que lo ve en `/dashboard/soporte` sin el nombre, el correo ni el pedido del cliente. Tiene 72 horas para responder; si no, el caso vuelve a soporte con prioridad alta (tarea programada cada hora en `/api/cron/soporte`).
  - Si quien pidió ayuda responde a un caso resuelto, se reabre y queda en la auditoría. Un caso cerrado no admite mensajes.
  - Los correos de aviso solo llevan el número del caso y un enlace; nunca el contenido.
  - Las rutas `/account/*` piden sesión también desde el proxy.

- Ajustes de cuenta de la V2.0 (V7; IAM-02, IAM-06):
  - `/account/settings`, enlazado desde el menú de usuario: nombre visible, país, idioma (la página se abre en el elegido), correo y preferencias de correo (novedades de versiones, resumen semanal para creadores y comunicaciones comerciales, apagadas por defecto y con fecha de consentimiento).
  - Cambiar el correo o cerrar la cuenta exige haber iniciado sesión en los últimos 15 minutos; si no, se pide volver a entrar.
  - «Descargar mis datos»: un JSON con cuenta, pedidos, biblioteca, descargas, valoraciones, favoritos y preferencias. De las ventas solo van importes; nunca datos de quien compró.
  - Cerrar la cuenta: hay que escribir CERRAR. El perfil se anonimiza, lo que vendía deja de venderse (quien lo compró lo conserva) y se conservan pedidos y facturas por obligación legal. No se puede volver a entrar.
  - El admin suspende una cuenta con motivo obligatorio, que la persona ve en sus ajustes; reactivar la deja como estaba. Todo queda en la auditoría. Una cuenta suspendida o cerrada no vende ni regala productos; sus compradores conservan lo que tienen.
  - El menú del admin «Comisiones» pasa a «Ajustes».

- Biblioteca e instalación guiada de la V2.0 (V6; LIB-01, LIB-03, LIB-04, LIB-05, LIB-06, POR-03):
  - Cada producto de la biblioteca tiene su guía en `/library/<id>`: pasos numerados, el prompt exacto de `PROMPT.md` para copiar, la prueba inicial de `TESTS.md`, combinaciones probadas, qué hacer si algo falla y contacto. Arca nunca pide credenciales de Claude.
  - Se ve la huella SHA-256 del ZIP y cómo comprobarla en Windows, Mac o Linux.
  - Lista de versiones con sus novedades: se puede descargar una anterior; una nueva nunca sustituye sola la instalada. Las versiones en cuarentena, rechazadas o retiradas no se descargan.
  - Qué actualizaciones incluye la licencia es la decisión D04: ajuste en `/admin/ajustes`, vacío por defecto (todas, como hasta ahora).
  - Si el comprador descargó una versión que después se retiró, la biblioteca le avisa con el motivo y le recuerda que Arca no puede borrar su copia local.
  - Botones voluntarios «Instalado correctamente» / «Necesito ayuda», una respuesta por persona y versión que se puede cambiar. Descargar no cuenta como instalar. El creador ve por versión cuántos descargaron, instalaron, pidieron ayuda o no respondieron.

- Matriz de compatibilidad de la V2.0 (V5; POR-02, MOD-03):
  - El admin define en `/admin/compatibilidad` las combinaciones a probar (cliente de Claude × plan × modo de importación). No viene ninguna de serie: la lista es la decisión D02.
  - En la revisión de cada versión se registra una prueba (funciona o falla, notas, evidencia y minutos). Queda guardada con la huella del paquete probado y no se puede editar.
  - La ficha del producto solo dice «Probado en…» cuando hay una prueba válida; marca los fallos, lo pendiente y lo caducado (más de 30 días, configurable).
  - Interruptor `compat_required_for_sale` (apagado por defecto, D02): si se enciende, no se vende nada sin al menos una prueba válida.
  - Nadie puede aprobar, rechazar ni probar su propio producto (MOD-03), tampoco un admin.
  - La lista de comprobación de la revisión incluye la prueba funcional.

- Estados de versión de la V2.0 (V4; PKG-04, PKG-05, MOD-04):
  - Una versión pasa por «en revisión», «aprobada» y «publicada»; la anterior queda «sustituida». También puede estar «rechazada», «en cuarentena» o «retirada».
  - La base de datos solo permite los cambios de estado previstos, también al admin, y nunca deja cambiar el paquete de una versión revisada.
  - Historial de estados que no se puede editar ni borrar: quién, cuándo y por qué. Lo ven el creador y el admin.
  - El admin puede poner una versión en cuarentena, liberarla con evidencia, rechazarla o retirarla. Retirar la actual devuelve a los compradores la versión anterior; si no queda ninguna, el artefacto deja de venderse.
  - El creador ve el historial de versiones con su estado y el motivo.
  - Una biblioteca cargada desde un CDN (jsDelivr, unpkg, esm.sh, cdnjs…) tiene que estar declarada en `manifest.json`; si no, la subida se rechaza.

- Paquete y manifiesto de la V2.0 (V3; PKG-01, PKG-02, PKG-03, PKG-05, PKG-06):
  - El paquete es siempre un .zip con `artifact.html`, `INSTALL.md`, `PROMPT.md`, `LICENSE.md` y `TESTS.md` en la raíz; `assets/`, `examples/`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md` y `README.md` son opcionales.
  - Arca comprueba el `manifest.json` del autor (si lo trae), rechaza campos sensibles y huellas que no cuadran, y genera el manifiesto v1 definitivo con la huella SHA-256 de cada archivo. El comprador recibe ese ZIP final, idéntico cada vez que se monta.
  - Límites nuevos: 25 MB comprimido y 200 archivos.
  - Plantilla descargable en `/plantilla-paquete.zip`, enlazada desde el panel del creador.
  - La revisión del admin comprueba que el ZIP guardado coincide con su manifiesto.

- Alineación con la V2.0, navegación y ayuda (Fase 10):
  - Menú de escritorio de CAT-01: Explorar, Categorías, Cómo funciona, Vender y Ayuda; también en el pie.
  - `/categories` y `/categories/<slug>`: página propia por categoría, con su imagen para compartir y en el sitemap. Las categorías retiradas redirigen.
  - `/how-it-works`: qué se compra, cómo se reconstruye en Claude y cómo se vende; qué no hace Arca.
  - `/help` (SUP-02): preguntas frecuentes por tema, con datos estructurados FAQPage.

- Alineación con la V2.0, primera parte (Fase 10):
  - Siete categorías de PRO-04 (productividad, negocios, automatización, educación, diseño, desarrollo y utilidades). Los productos de las retiradas pasan a la más cercana y los enlaces antiguos redirigen.
  - Ficha (CAT-04, SEC-02): galería de capturas y vídeo y un recuadro con versión, licencia, entrega, soporte y devoluciones. La demo en vivo queda apagada salvo `LIVE_PREVIEW_ENABLED=1`.
  - Interruptor `CHECKOUT_ENABLED` (POR-06, PAY-06, GATE-06): sin él no se inician compras nuevas; lo gratuito, los webhooks y los reembolsos siguen funcionando.
  - Textos con el mensaje central de la estrategia: «Herramientas descargables para resolver tareas reales con tu cuenta de Claude».

- Especificación de lanzamiento V2.0 (Fase 10):
  - Tres documentos de producto en `docs/producto/`: especificación V2.0 (documento de desarrollo), diseño de cinco artefactos demo y estrategia de marketing y comercial.
  - ADR 0008: la V2.0 manda sobre `SPEC.md`, la ficha deja de ejecutar demos, la compra queda tras un interruptor hasta el visto bueno legal y fiscal, y se mantienen las rutas actuales.
  - `pendientes.md` con la comparación por requisito y el plan V1–V14.

- Administración (Fase 9):
  - `/admin/categorias`: crear, renombrar (español e inglés), elegir icono, ordenar y borrar categorías vacías. Los nombres del catálogo salen ya de la base de datos.
  - `/admin/pedidos`: buscar pedidos y reembolsarlos con motivo. Devuelve el pago completo, recupera del creador su parte y queda en la auditoría; el acceso se retira cuando Stripe lo confirma.
  - El login solo muestra los botones de Google y GitHub si están activados en Supabase.

- Crecimiento (Fase 9):
  - Eventos de PostHog del Anexo B.6. En el navegador, solo con consentimiento: `share_clicked` y `waitlist_joined`. Desde el servidor, recuentos anónimos sin datos de nadie: `creator_onboarded`, `artifact_published`, `checkout_started` y `purchase_completed`.
  - Feed de novedades para herramientas de publicación: `/api/feed/new-artifacts.json` (JSON Feed) y `/api/feed/rss.xml` (RSS), con UTM `utm_source=feed`.
  - Política de privacidad actualizada con los recuentos anónimos.

- Calidad (Fase 9):
  - Pruebas de navegador con sesión iniciada (trabajo `e2e-sesiones`, con Supabase local): comprador, creador y admin.
  - Lighthouse CI en cada PR sobre la app compilada (rendimiento ≥ 90, accesibilidad, SEO y buenas prácticas ≥ 95). Se retira `e2e.yml`, que nunca llegaba a ejecutarse.

- Móvil y pulido (Fase 9):
  - Barra de navegación inferior en móvil (Inicio, Explorar, Biblioteca, Vender), con botones de 44 px o más. No sale en la ficha de un artefacto, que ya tiene abajo su barra de compra; el aviso de cookies queda por encima de ella.
  - Fundido corto del contenido al navegar dentro de la web (View Transitions); se desactiva con «reducir movimiento».
  - Imagen para compartir una categoría (`/api/og/categoria/<slug>`), lista para cuando las categorías tengan página propia.

- Revisión del plan: [docs/pendientes.md](docs/pendientes.md) con lo que falta (código, claves y decisiones, ajustes) y la Fase 9 en la especificación.

- Fase 8 (observabilidad), ver [runbook](docs/runbooks/activar-observabilidad.md):
  - Sentry registra los errores del servidor y del navegador, sin datos personales (ni IP, ni cookies, ni formularios). Los fallos del webhook y del pago de Stripe llevan su etiqueta para poder avisar.
  - PostHog mide páginas vistas solo si se aceptan las cookies de medición; sin grabación de sesiones. Si se retira el consentimiento, deja de medir.
  - Las dos herramientas están apagadas mientras no haya claves: no se descarga su código ni se amplía la CSP.
  - Privacidad y cookies actualizadas con los dos proveedores.

- Fase 8 (calidad y documentación):
  - Pruebas de navegador en cada PR (nuevo trabajo `e2e` en CI), con comprobación de las cabeceras de seguridad.
  - Pruebas de RLS para las tablas que no tenían (`supabase/tests/09_rls_revision.sql`).
  - Rendimiento: el validador (Zod) ya no se descarga en el navegador en Explorar ni en la ficha; el fondo del hero se precarga; el pie ya no salta al cargar (CLS). Zod sin `eval`, acorde con la CSP.
  - Accesibilidad: el título de los estados vacíos es `h2`; el enlace del aviso de cookies dice a dónde lleva.
  - Documentación: [arquitectura](docs/arquitectura.md), [operaciones](docs/operaciones.md), [checklist de producción](docs/checklist-produccion.md) y runbooks de webhook caído, reembolso manual, incidente de seguridad y copias de seguridad.

- Fase 8 (seguridad), ver [ADR 0007](docs/decisiones/0007-cabeceras-y-limites.md):
  - Cabeceras de seguridad en toda la web: CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy, nosniff y COOP. Se quita `X-Powered-By`.
  - Límite de peticiones en el login, las subidas, las descargas, el pago, el webhook de Stripe, la lista de espera y las valoraciones. Usa Upstash Redis si está configurado; si no, memoria.

- Fase 7 (idiomas), con next-intl ([ADR 0006](docs/decisiones/0006-idiomas.md)):
  - La web en español (`/es`, por defecto) e inglés (`/en`). Las URL sin idioma redirigen al de la cookie del selector o al del navegador.
  - Selector de idioma en la cabecera; la elección se recuerda un año (cookie `arca_locale`, añadida a la política de cookies).
  - Precios, porcentajes y fechas con el formato de cada idioma. Stripe Checkout se abre en el idioma de la página.
  - `hreflang` y URL canónica en cada página; el sitemap lista las dos versiones.
  - Traducido: zona pública y de comprador. Siguen en español el panel del creador, la administración, `/brand`, los correos y los textos legales (con aviso en inglés).
  - Test que comprueba que los dos idiomas tienen las mismas claves y variables.

- Fase 7 (legal y crecimiento):
  - Textos legales en `/legal/…` (términos, privacidad, cookies, acuerdo del creador, reembolsos y aviso legal), marcados «Borrador — revisar con abogado», sin indexar y con los datos de la empresa como [PENDIENTE]. Enlazados en el pie, el alta de creador y la compra.
  - Aviso de cookies con consentimiento real: aceptar y rechazar pesan igual, la elección se guarda 6 meses y se cambia desde la política de cookies. Al principio no había cookies de medición.
  - `/creators` (ventajas, cómo funciona, comisión vigente) y `/waitlist` con contador.
  - UTM y referidos sin cookies: la lista de espera guarda de dónde viene cada alta y el enlace `?ref=<usuario>` apunta quién invitó a una cuenta nueva. El panel muestra tu enlace de invitación y cuántos han llegado con él.
  - Kit de lanzamiento al aprobarse un artefacto: imágenes 1080×1080, 1080×1350 y 1200×675 descargables y textos para X y LinkedIn con UTM. El correo de aprobación lo enlaza.
  - Migración `crecimiento` con pruebas en `supabase/tests/08_crecimiento.sql`.

- Fase 7 (correos), con Resend y React Email. Apagados hasta configurar Resend y un dominio ([guía](docs/runbooks/activar-correos.md)):
  - Bienvenida (una sola vez), «Has hecho una venta» al creador, «Aprobado» / «Necesita cambios» (artefactos y versiones, con el motivo), aviso de versión nueva a quien lo pidió y resumen semanal de los lunes para creadores con actividad.
  - Plantillas de Arca para el enlace de acceso y la confirmación de correo de Supabase (`supabase/templates/`, se regeneran con `pnpm email:templates`).
  - «Avisos por correo» en el panel del creador para activar o desactivar el resumen semanal.
  - Migración `correos` con pruebas en `supabase/tests/07_correos.sql`.

- Fase 7 (comunidad):
  - Valoraciones de 1 a 5 estrellas con comentario, solo de quien tiene el artefacto (y nunca del propio creador). Se pueden editar y borrar; se marcan como «editada».
  - El creador puede responder en público a cada valoración (una respuesta, editable o eliminable).
  - Favoritos (botón en la ficha y página `/favoritos`, también en el menú de usuario) y «Avísame de versiones nuevas».
  - Migración `comunidad` con pruebas en `supabase/tests/06_comunidad.sql`.

- Fase 6 (biblioteca y entrega):
  - `/library`: lo que tienes, con descarga, versión actual, tamaño, instrucciones del creador, enlace a la versión publicada por el creador, pedido y licencia. Aviso de **versión nueva** (con sus novedades) si descargaste una anterior. Lo comprado se conserva aunque el creador lo retire de la venta.
  - Descarga segura: la base de datos comprueba que lo tienes y el límite de 20 descargas por hora, registra la descarga y abre durante 5 minutos el permiso para firmar la URL de ese paquete (la URL caduca en 5 minutos). El archivo se llama `<artefacto>-v<versión>`.
  - Certificado de licencia en PDF (`/library/licencia/<id>`) con titular, artefacto, creador, fecha, tipo de licencia y resumen de lo que permite (orientativo, pendiente de revisión legal).
  - Correo «Gracias por tu compra» al confirmarse el pago, con Resend. Apagado hasta configurar la clave y un dominio ([guía](docs/runbooks/activar-correos.md)).
  - «Mis pedidos» en el menú de usuario.
  - Migración `biblioteca` con pruebas en `supabase/tests/05_biblioteca.sql`.

- Fase 5 (pagos con Stripe Connect). El código está completo y los pagos quedan apagados hasta configurar las claves ([guía](docs/runbooks/activar-stripe.md)):
  - «Conseguir gratis» funciona: añade el artefacto a tu cuenta (pide entrar si no hay sesión). La caja de compra muestra «Ya es tuyo» si ya lo tienes y «Es tuyo» al creador.
  - Compra en `/comprar/<artefacto>`: casilla obligatoria de acceso inmediato y renuncia al desistimiento (se guarda con fecha en el pedido) y pago en Stripe Checkout (tarjeta, Apple Pay, Google Pay, Link), con IVA incluido y NIF de empresa opcional cuando se active Stripe Tax.
  - Pedidos en `/pedidos` y `/pedidos/<id>`, con estado, IVA y la renuncia aceptada.
  - Webhook `/api/webhooks/stripe`: comprueba la firma (cuenta y Connect), no procesa dos veces el mismo evento y gestiona pagos completados, diferidos y caducados, reembolsos, cuentas de creadores y transferencias fallidas.
  - `/dashboard/cobros`: alta del creador en Stripe Connect Express, estado de la cuenta y acceso a su panel de Stripe. La estadística «Cobros» del panel lleva aquí.
  - Migración `pagos`: comisión por creador (propia, Creador Fundador o general), pedidos y ajuste de IVA y comisión al confirmarse el pago, registro de eventos de Stripe y funciones reservadas al servidor. Pruebas en `supabase/tests/04_pagos.sql`.
  - [ADR 0005](docs/decisiones/0005-iva-y-comision.md): cobro, IVA y comisión, **a validar con asesor fiscal**.

- Fase 4 (moderación):
  - Cola de revisión en `/admin` con artefactos nuevos y versiones nuevas, del más antiguo al más reciente.
  - Ficha de revisión: demo aislada, ficha completa, versiones, nuevo análisis del paquete al abrirla (con comprobación de su huella SHA-256), descarga temporal del paquete, comprobaciones automáticas y a mano, y aprobar o rechazar con motivo.
  - Reportes (marcar en revisión, resolver o descartar), usuarios (comisión propia y bloqueo), destacados, comisiones de la plataforma y registro de auditoría.
  - Migración `rechazo_conserva_paquete`: rechazar un artefacto ya no rechaza su paquete. Así, si el problema era la ficha, el creador la corrige y lo reenvía sin volver a subir el paquete.
  - Migración `storage_borrar_propios`: cada usuario puede ver sus propios archivos de demos, medios y avatares. Storage lo exige para borrarlos o sustituirlos; sin ello, al quitar una captura o cambiar la portada, el archivo viejo se quedaba ocupando espacio.

- Fase 4 (panel del creador):
  - `/dashboard`: artefactos con estado, versión, ventas, ingresos y valoración; acciones para editar, subir versión nueva, archivar, restaurar y borrar borradores. En el móvil, tarjetas en vez de tabla. Aviso si la cuenta está bloqueada.
  - Asistente de 4 pasos en `/dashboard/artefactos/<id>`: archivos, detalles, precio y licencia, y vista previa con envío a revisión (lista de lo que falta).
  - Subidas directas a Supabase con progreso real (sin pasar por el límite de 4,5 MB de Vercel). El servidor revisa cada archivo: tipo real, tamaño, zips peligrosos (rutas que escapan de la carpeta, enlaces, cifrado, ejecutables, bombas zip) y patrones de código sospechoso (minería, `eval`, exfiltración, captura de credenciales).
  - Guardado automático de detalles y precio en borradores. En un artefacto publicado se guarda a mano, avisando de que vuelve a revisión.
  - Versión nueva en `/dashboard/artefactos/<id>/version`: número, cambios e instrucciones. Se revisa sin retirar el artefacto.
  - `/dashboard/ventas`: totales y gráfico de los últimos 30 días o 12 meses, y lista de pedidos. Los cobros con Stripe llegan en la Fase 5.
  - Vista previa privada del borrador en `/preview/borrador/<id>`, aislada igual que la pública.

- Fase 4 (base de datos): migración `creador_moderacion`.
  - Acuerdo de creador obligatorio para publicar (`accept_creator_agreement`), con resumen en «Hazte creador».
  - Cada versión del paquete se revisa. Solo una versión aprobada puede ser la actual, y la elige el sistema (la de número más alto), no el creador.
  - Cambiar el contenido o los medios de un artefacto publicado lo devuelve a revisión. El precio y la licencia se cambian sin revisión.
  - Bloqueo de usuarios y comisión propia por creador.
  - Acciones del admin con auditoría: aprobar o rechazar artefactos y versiones, destacar, comisiones, reportes y listado de usuarios.
  - Tipos de TypeScript regenerados desde el esquema real.

- Fase 3 (catálogo público):
  - Portada con buscador, categorías, Destacados, Nuevos, Más vendidos, creadores destacados, llamada a creadores y lista de espera.
  - `/explore` con búsqueda de texto, filtros (categoría, precio, valoración, licencia), orden y paginación en la URL. En el móvil los filtros se abren en un panel lateral.
  - Ficha `/a/<slug>` con vista previa en vivo, capturas, descripción, requisitos, historial de versiones, reseñas, creador, relacionados, botón de compra fijo en el móvil y compartir con UTM. Las compras se activan en la Fase 5.
  - Perfil público de creador en `/c/<usuario>`, página de «no encontrado» y página de error.
  - Vista previa segura en `/preview/<slug>` ([ADR 0004](docs/decisiones/0004-vista-previa-aislada.md)).
  - Búsqueda de artefactos en la paleta ⌘K (`/api/search`).
  - SEO: `sitemap.xml` (artefactos, creadores y categorías), `robots.txt` (solo se indexa producción), datos estructurados JSON-LD (Product, Offer, AggregateRating, Person, ProfilePage) e imágenes Open Graph dinámicas por artefacto y por creador.
  - Migración `catalogo`: columna `featured` (solo la cambia un admin) y funciones `search_artifacts` y `featured_creators`, con sus pruebas de base de datos.

- Fase 2 (autenticación): login con enlace mágico, Google y GitHub (Supabase Auth con `@supabase/ssr`), vuelta en `/auth/callback` y cierre de sesión.
  - `src/proxy.ts` refresca la sesión y protege `/library`, `/dashboard` (creador), `/admin` (admin) y `/onboarding`; las páginas lo vuelven a comprobar en el servidor.
  - «Hazte creador» en `/onboarding/creador` y menú de cuenta en la cabecera.
  - Páginas base de `/library`, `/dashboard` y `/admin` (en construcción).
  - Sin variables de Supabase la web sigue funcionando y el login muestra un aviso.

- Fase 2 (modelo de datos): migraciones de Supabase con 14 tablas, RLS en todas, permisos por columna, triggers (perfil al registrarse, búsqueda, valoraciones, reglas de estado), funciones `become_creator` y `claim_free_artifact`, 4 buckets de Storage con sus reglas, 10 categorías y seed de desarrollo (3 creadores, 20 artefactos).
  - Pruebas de la base de datos sin Docker (`pnpm db:test`) y job `database` en el CI.
  - Tipos TypeScript del esquema (`src/lib/supabase/database.types.ts`, `pnpm db:types`).
  - Guía [runbooks/supabase.md](docs/runbooks/supabase.md).

- Fase 1: sistema de diseño y marca.
  - Tokens (color, tipografía, radios, sombras, movimiento) en `globals.css` y `src/lib/brand.ts`, con modo oscuro por defecto y claro según el sistema; tests de contraste WCAG AA.
  - Logo (cofre «A» con chispa) en SVG y PNG, favicon, iconos de app, manifiesto PWA e imagen OG por defecto, generados con `pnpm brand:assets`.
  - Componentes shadcn/ui (Radix) con la marca y componentes propios: `ArtifactCard`, `PriceTag`, `RatingStars`, `EmptyState`, `Logo`, cambio de tema y paleta de comandos ⌘K.
  - Páginas `/brand` (manual de marca vivo), `/press` (kit de prensa) y plantillas de redes en `/brand/social/<formato>`.
  - `brand-kit/README.md`.
  - E2E: axe en modo claro y oscuro, errores de JavaScript, manifiesto, iconos, plantillas sociales y ⌘K.
- ADR 0003: costes mínimos (planes gratuitos, sin GitHub Pro, Stripe más adelante).
- `branch-guard.yml`: aviso en rojo si llega a `main` o `dev` un commit que no viene de un PR.

- Fase 0: base del proyecto con Next.js 16 (App Router), TypeScript estricto, Tailwind CSS 4 y pnpm.
- Calidad: ESLint, Prettier, Vitest con cobertura mínima del 70 % en `src/lib/`, Playwright + axe y Lighthouse CI.
- CI/CD en GitHub Actions: `ci.yml`, `e2e.yml`, `db-migrate.yml`, `release.yml` y `codeql.yml`; Dependabot.
- Endpoint `/api/health` para el smoke test de cada despliegue.
- Documentación: README, CONTRIBUTING, entornos, ADR 0001 (stack) y 0002 (Stripe frente a Shopify), runbook de rollback.

### Corregido

- Crear o guardar una categoría con el icono «Chispa (por defecto)» daba «Icono no válido».
- Las páginas con sesión iniciada fallaban al prerenderizar porque Supabase leía la hora antes de tiempo; ahora lo hace en la petición.
- El aviso de cookies decía que no usábamos cookies de medición; ahora menciona PostHog.

### Cambiado

- Los ingresos netos del creador descuentan el IVA además de la comisión. La comisión se calcula sobre el precio sin IVA.
