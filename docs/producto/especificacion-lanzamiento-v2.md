DOCUMENTO MAESTRO / VERSIÓN 2.0 / BORRADOR PARA APROBACIÓN

Marketplace de  
artefactos para Claude

## Especificación funcional, técnica, comercial y operativa de lanzamiento

Plataforma independiente de compraventa de paquetes digitales
descargables, preparados para reconstruir herramientas en la cuenta
propia de Claude del comprador.

## 120 requisitos originales ampliados

20 áreas de desarrollo · flujos y reglas de negocio · criterios de
aceptación nominales y negativos · anexos de implementación · control de
lanzamiento.

## Decisión de producto

El marketplace distribuye código, recursos, documentación y licencia. No
vende acceso a cuentas de Claude ni enlaces públicos, no ejecuta las
aplicaciones de compradores y no consume tokens de IA por ellos. No es
un servicio oficial de Anthropic.

## Estado del proyecto

Diseño de producto, no implementación. Todos los requisitos permanecen
pendientes de validación y ejecución. El objetivo es que un equipo pueda
convertir este documento en backlog y casos de prueba, sin tratar
decisiones legales, fiscales o de portabilidad como ya resueltas.

## Control documental

| **Campo**     | **Valor**                                                     |
| ------------- | ------------------------------------------------------------- |
| Base revisada | V1.0, 120 requisitos, 20 áreas                                |
| Versión       | V2.0 ampliada; sustituye V1.0 como propuesta de diseño        |
| Fecha         | 8 de diciembre de 2026                                        |
| Destinatarios | Product, UX/UI, desarrollo, QA, finanzas, legal y operaciones |
| Prioridades   | P0 = gate de lanzamiento; P1 = evolución posterior            |

CONTROL DE CAMBIOS

# Revisión crítica y decisiones

Se conservan todos los ID de V1.0. Cada requisito añade diseño de
funcionamiento y pruebas específicas. Las precisiones de V2.0 prevalecen
frente a criterios ambiguos de V1.0.

| **Hallazgo de revisión**                | **Corrección V2.0**                                                                                                     |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Portabilidad confundida con importación | Matriz de compatibilidad real, fixture y cuenta independiente; no se garantiza importación nativa ni fidelidad exacta.  |
| URL firmada no es identidad             | Bearer temporal: autorizar emisión, limitar vida y documentar ventana residual. Proxy si se exige revocación inmediata. |
| Pago y fiscalidad mezclados             | Modelo de proveedor contractual, sujeto pasivo, PSP y reparto como decisiones distintas. Ledger separado de payout.     |
| Sustituir fallos del PoC oculta tasa    | Mantener muestra original, registrar fallos y calcular tasa de éxito bruta; sustituir solo para catálogo.               |
| Validación de ZIP insuficiente          | Cuarentena, escaneo, límites de expansión, revisión del prompt y pruebas con hash exacto.                               |
| Demo interactiva implica ejecución      | MVP con imágenes y vídeos sanitizados; sandbox activo se difiere hasta threat model.                                    |
| Desistimiento ≠ conformidad             | Consentimiento, soporte duradero, función online y remedios; revisión de vigencia normativa.                            |
| Falta de diseño implementable           | Anexos de rutas, datos, API, estados, dinero, pruebas, operación y lanzamiento.                                         |

## Supuestos explícitos para estimar y construir

España inicialmente, EUR, ES/EN, comerciantes profesionales verificados;
territorios fiscales diferenciados solo si aprobados. Comisión 20% de
base neta; precios orientativos 5–99 EUR. Compra de un producto/un
vendedor, licencia personal o comercial según términos aprobados. No
carrito multivendedor, suscripciones ni integraciones de IA no probadas
en el MVP. Son propuestas revisables, no autorizaciones de negocio.

NAVEGACIÓN

# Índice de requisitos

01 Producto, alcance y modelo de negocio · PRO-01–PRO-06 / pág. 4

02 Prueba de portabilidad y contrato del producto · POR-01–POR-06 / pág.
6

03 Formato de distribución y versionado · PKG-01–PKG-06 / pág. 8

04 Experiencia pública, catálogo y descubrimiento · CAT-01–CAT-06 / pág.
10

05 Identidad, cuentas y permisos · IAM-01–IAM-06 / pág. 12

06 Portal del creador y alta comercial · VEN-01–VEN-06 / pág. 14

07 Ingesta, revisión y moderación · MOD-01–MOD-06 / pág. 16

08 Checkout, pedidos y compra · ORD-01–ORD-06 / pág. 18

09 Pagos, comisiones, impuestos y liquidaciones · PAY-01–PAY-06 / pág.
20

10 Biblioteca, descarga e instalación · LIB-01–LIB-06 / pág. 22

11 Confianza, reseñas, soporte y devoluciones · SUP-01–SUP-06 / pág. 24

12 Backoffice y operaciones internas · ADM-01–ADM-06 / pág. 26

13 Arquitectura, datos e integraciones · TEC-01–TEC-06 / pág. 28

14 Seguridad, privacidad y prevención de fraude · SEC-01–SEC-06 / pág.
30

15 Legal, fiscal, marca y accesibilidad · LEG-01–LEG-06 / pág. 32

16 Calidad no funcional, SEO y analítica · NFR-01–NFR-06 / pág. 34

17 Entornos, despliegue y operación · OPS-01–OPS-06 / pág. 36

18 QA, UAT y trazabilidad de requisitos · TST-01–TST-06 / pág. 38

19 Go-to-market, indicadores y lanzamiento · GTM-01–GTM-06 / pág. 40

20 Roadmap, decisiones y gates de salida · GATE-01–GATE-06 / pág. 42

Anexos de implementación: mapa de pantallas, permisos, datos, APIs,
estados, paquete portable, finanzas, pruebas, operación, decisiones y
referencias. Pág. 44 en adelante.

ÁREA 01 / REQUISITOS 1–3 DE 6

# Producto, alcance y modelo de negocio

Objetivo: permitir que creadores independientes vendan paquetes
descargables de artefactos compatibles con Claude, que el comprador
reconstruya y utilice en su propia cuenta. No es un servicio oficial de
Anthropic ni un alojamiento de aplicaciones.

## PRO-01 · P0 \| Propuesta de valor

**Alcance.** Explicar en la landing que se adquiere código/recursos con
licencia e instrucciones; Claude y sus límites son externos.

**Funcionamiento y reglas.** Landing → catálogo → ficha → pago →
biblioteca → descarga → reconstrucción. Mostrar antes de comprar qué se
entrega, qué queda fuera y el coste externo de Claude. El vendedor
ofrece una licencia, no una cuenta ni una suscripción a Claude.

**Aceptación base.** Un usuario nuevo identifica qué compra, cómo lo
instala, qué plan necesita y que la plataforma no ejecuta su artefacto.

**Pruebas adicionales y evidencia.** Prueba de comprensión con 10
usuarios: al menos 9 distinguen paquete, cuenta externa y ausencia de
importación garantizada. Evidencia: test UX y capturas ES/EN.

## PRO-02 · P0 \| Mercado inicial

**Alcance.** Propuesta: vendedores profesionales verificados de España,
compradores de España, EUR, interfaz ES/EN; expansión por países
habilitados tras revisión fiscal y de pagos.

**Funcionamiento y reglas.** Aplicar allowlist de país en alta de
vendedor y cotización de compra; distinguir residencia comercial, país
de facturación y lengua. No inferir elegibilidad únicamente de IP. Para
discrepancias solicitar comprobación sin recopilar datos excesivos.

**Aceptación base.** No se permiten compras ni altas comerciales fuera
de la lista aprobada; país, moneda e idioma son configurables. No se
anuncia alcance global sin autorización.

**Pruebas adicionales y evidencia.** España habilitada; país no
autorizado devuelve COUNTRY_UNSUPPORTED antes del cobro. Probar
dirección incoherente, cambio de país y vendedor pendiente; evidenciar
matriz fiscal.

## PRO-03 · P0 \| Monetización

**Alcance.** Pago único, publicaciones gratuitas, comisión objetivo del
20% sobre base neta sin IVA; costes y sujeto que los soporta definidos
en contrato. Precios iniciales orientativos 5–99 EUR.

**Funcionamiento y reglas.** El creador introduce precio base y
licencia; mostrar precio final con impuestos, comisión, costes estimados
y neto. Publicar tarifa versionada y fecha de vigencia. La cotización
final conserva condiciones y moneda.

**Aceptación base.** El vendedor ve una simulación exacta de su ingreso
antes de publicar; la tarifa vigente queda congelada por pedido, no
cambia retroactivamente.

**Pruebas adicionales y evidencia.** Con base 20 EUR y comisión 20%,
comisión 4 y saldo 16 antes de impuestos/gastos según contrato. Cambiar
tarifa a 25% no modifica orden anterior; test de céntimos.

ÁREA 01 / REQUISITOS 4–6 DE 6

# Producto, alcance y modelo de negocio

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## PRO-04 · P0 \| Catálogo inicial

**Alcance.** HTML/JS autocontenido, sin credenciales ni datos de
terceros; React solo si la portabilidad se certifica. Categorías:
productividad, negocios, automatización, educación, diseño, desarrollo y
utilidades.

**Funcionamiento y reglas.** Ficha de tipo incluye runtime, entrada,
datos de ejemplo, dependencias, funciones y límites. MVP admite HTML/JS
autocontenido solo tras PoC; las variantes React, IA o conectores
permanecen inactivas hasta prueba específica.

**Aceptación base.** Solo se publican tipos aprobados, con requisitos de
plan y versión de Claude documentados. Se excluyen productos que
requieran infraestructura externa no declarada.

**Pruebas adicionales y evidencia.** Enviar un HTML admitido y otro que
exige API externa: el primero pasa a revisión, el segundo se bloquea o
solicita corrección. La categoría no sustituye la verificación técnica.

## PRO-05 · P0 \| Roles y alcance

**Alcance.** Visitante, comprador, creador, moderador, soporte,
finanzas, administrador. Una cuenta puede comprar y vender; privilegios
separados.

**Funcionamiento y reglas.** Visitante lee público; comprador administra
sus pedidos; creador gestiona sus productos; moderación decide
publicación; soporte atiende casos; finanzas liquida; admin gestiona
configuración. Roles acumulables sin elevar privilegios por compra.

**Aceptación base.** Cada rol tiene permisos explícitos y no accede a
operaciones de otros usuarios; no existen cuentas administrativas
públicas.

**Pruebas adicionales y evidencia.** Matriz usuario × acción × recurso
con pruebas positivas y negativas: creador no aprueba su producto ni
finanzas altera permisos; visitante no ve ZIP. Guardar informe RBAC/RLS.

## PRO-06 · P1 \| Evolución

**Alcance.** Bundles, cupones, carrito multivendedor, afiliación,
suscripciones, otros asistentes, importación automática si existe
interfaz oficial.

**Funcionamiento y reglas.** Mantener interfaces por proveedor y
plataforma destino; evitar lógica Claude en el cálculo de dinero. Crear
backlog separado para carrito, licencias de equipo, ofertas, afiliación,
traducción e importación automática.

**Aceptación base.** No se bloquea el lanzamiento por estas capacidades;
están separadas del flujo inicial de un producto/un vendedor por compra.

**Pruebas adicionales y evidencia.** Ninguna ruta P1 es requisito de
checkout. Feature flags desactivados por defecto; no mostrar CTA sin
funcionalidad; backlog con dependencia y métrica de valor.

ÁREA 02 / REQUISITOS 1–3 DE 6

# Prueba de portabilidad y contrato del producto

DEPENDENCIA PRINCIPAL. Anthropic distingue artefactos legacy y nuevos;
no se presupone exportación o importación universal. Se vende una
versión portable comprobada, no un enlace público ni una sesión de
Claude. Fuentes \[1–3\].

## POR-01 · P0 \| Prueba de concepto

**Alcance.** Construir 10 artefactos representativos (calculadora,
dashboard, simulador, gestor, visualización, juego, formulario, editor,
datos CSV y herramienta con IA si procede); reproducirlos desde cuenta
independiente.

**Funcionamiento y reglas.** Seleccionar 10 muestras originales,
congelar hash y fixtures. Exportar lo disponible, construir ZIP y
reconstruir desde cuenta limpia sin sesión del autor. Registrar plan,
web/móvil, pasos, tiempo, diferencias y resultados; conservar fallos en
denominador bruto.

**Aceptación base.** Los candidatos admitidos pasan su suite; se
conservan resultados de las 10 muestras originales, incluidas las
fallidas. La sustitución no altera la tasa de éxito original.

**Pruebas adicionales y evidencia.** Cada candidato admitido pasa todas
las pruebas; informar tasa sobre los 10 originales incluso si se
sustituyen. Si ningún formato es repetible, NO-GO. Evidencia: vídeo o
capturas, hashes y casos.

## POR-02 · P0 \| Matriz de compatibilidad

**Alcance.** Probar planes y dispositivos objetivo, capacidades de
archivos, código, ejecución, persistencia, conectores y límites;
declarar incompatibilidades.

**Funcionamiento y reglas.** Crear registros por tipo de artefacto,
plan, cliente, modalidad de importación y fecha. Estados tested, failed,
untested, stale. Mostrar únicamente soporte probado; repetir tras cambio
de Anthropic o cada 30 días propuestos.

**Aceptación base.** La ficha muestra únicamente combinaciones probadas;
cada versión tiene fecha de última verificación y requisitos. Una prueba
fallida bloquea la etiqueta compatible.

**Pruebas adicionales y evidencia.** Probar una combinación no
verificada y una caducada; ambas carecen de sello compatible. Cambiar
estado a failed desactiva compras afectadas; registro de prueba y fecha
visibles.

## POR-03 · P0 \| Instalación guiada

**Alcance.** Descargar ZIP, extraer, adjuntar archivos permitidos y
copiar prompt exacto para reconstrucción; proporcionar alternativa
manual si falla.

**Funcionamiento y reglas.** Entregar instrucciones web y dentro del
ZIP: extraer localmente, abrir conversación, adjuntar solo formatos
comprobados y copiar prompt delimitado, ejecutar fixture. Si hay error
mostrar recuperación y contacto. Nunca solicitar token o contraseña.

**Aceptación base.** Al menos 9 de 10 usuarios piloto sin conocimientos
técnicos instalan un producto sin ayuda en ≤10 min; 100% de productos
cumplen sus pruebas funcionales.

**Pruebas adicionales y evidencia.** Cronometrar 10 instalaciones por
usuarios no técnicos sin ayuda; ≥9 completan en 10 minutos y pasan
fixture. Medir abandono y mantener captura de cada error; no declarar
instalación por clic.

ÁREA 02 / REQUISITOS 4–6 DE 6

# Prueba de portabilidad y contrato del producto

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## POR-04 · P0 \| Integridad funcional

**Alcance.** Comparar original/reconstrucción con entradas y salidas
esperadas, estados y exportación de datos; no confiar solo en
apariencia.

**Funcionamiento y reglas.** Definir contrato de comportamiento: inputs
válidos e inválidos, outputs con tolerancias, estados iniciales,
reinicio, datos persistidos, exportación y UX esencial. Reconstrucción
puede variar visualmente, no alterar lógica crítica.

**Aceptación base.** Todos los casos obligatorios pasan en cuenta
limpia, sin datos ni conectores del autor. No se requieren tokens ni
credenciales del vendedor.

**Pruebas adicionales y evidencia.** Comparar suite de referencia y
reconstruida; ninguna credencial ni dato del autor. Probar bordes,
redondeo, CSV y dos cuentas; divergencia funcional bloquea versión.

## POR-05 · P0 \| Límites de uso

**Alcance.** Distinguir ejecución local, generación IA, conectores,
persistencia y costes del plan de Claude. Para MVP, bloquear
dependencias no validadas.

**Funcionamiento y reglas.** Diferenciar datos locales de memoria
externa, IA generativa, conectores, límites de adjuntos y cuota.
Describir impacto de uso sin prometer plan gratuito; dependencia
desconocida se considera no soportada.

**Aceptación base.** El usuario puede consultar requisitos antes de
pagar; si Claude cambia, se retira la compatibilidad afectada y se
notifica a los compradores.

**Pruebas adicionales y evidencia.** Simular pérdida de función o cuota:
mostrar advertencia, abrir incidencia y suspender venta si afecta
función esencial; informar afectados y ofrecer remedio conforme al
contrato.

## POR-06 · P0 \| Derechos y marca

**Alcance.** Revisar términos aplicables de Anthropic y derechos de
distribución, comercialización y uso de marca; utilizar nombre propio y
descripción de compatibilidad sin afiliación.

**Funcionamiento y reglas.** Inventariar derechos sobre código,
imágenes, prompts, marcas, fuentes y dependencias; aceptar declaración
de titularidad por versión. Revisar términos de Anthropic y evitar marca
o interfaz confundible con servicio oficial.

**Aceptación base.** Informe legal aprobado antes de activar pagos; no
se imita identidad oficial ni se distribuyen componentes propietarios
sin autorización.

**Pruebas adicionales y evidencia.** Legal emite dictamen fechado sobre
distribución y uso nominativo; paquete con asset sin derecho queda
rechazado. No habilitar checkout sin aprobación registrada.

ÁREA 03 / REQUISITOS 1–3 DE 6

# Formato de distribución y versionado

El paquete es la unidad comercial; cada publicación tiene una versión
inmutable. El manifiesto y los checksums se generan o verifican en
servidor. No se aceptan enlaces públicos como único entregable.

## PKG-01 · P0 \| Estructura ZIP

**Alcance.** Obligatorios: manifest.json, artifact.html (o fuente
aprobada), INSTALL.md, PROMPT.md, LICENSE.md, TESTS.md; opcionales
assets/, examples/, CHANGELOG.md, THIRD_PARTY_NOTICES.md.

**Funcionamiento y reglas.** Separar entrada ejecutable aprobada,
documentación, licencia y fixtures. Generar lista de archivos ordenada y
descargar ZIP final exacto. No entregar un enlace al artefacto como
sustituto del código.

**Aceptación base.** Validador rechaza archivos ausentes, rutas
inválidas o referencias rotas; el vendedor recibe errores de campo
accionables.

**Pruebas adicionales y evidencia.** Quitar INSTALL.md o alterar
entrypoint: error identificable y no publicación. ZIP conforme
reconstruye sin archivos ausentes; test del esquema y hash final.

## PKG-02 · P0 \| Manifiesto v1

**Alcance.** Campos: schemaVersion, productId, version SemVer,
entrypoint, type, locales, compatibility, requirements, dependencies,
permissions, installSteps, files con SHA-256, licenseId.

**Funcionamiento y reglas.** JSON UTF-8 con schemaVersion=1, productId y
version asignados, entrypoint relativo, compatibilidad enumerada,
permisos, dependencias y hash por archivo excepto manifiesto propio.
Hash SHA-256 del ZIP se guarda fuera del manifiesto.

**Aceptación base.** JSON Schema valida tipos, tamaños, campos
obligatorios y entradas; hash coincide con los bytes almacenados. Campos
sensibles prohibidos.

**Pruebas adicionales y evidencia.** Rechazar esquema desconocido, hash
distinto, rutas duplicadas y tipo inválido. Validar fixture bueno y malo
automáticamente; manifest server-side coincide con versión almacenada.

## PKG-03 · P0 \| Límites de carga

**Alcance.** Propuesta ZIP ≤25 MB, expandido ≤100 MB, máximo 200
archivos; sin archivos anidados, binarios ejecutables, enlaces
simbólicos ni rutas absolutas/../.

**Funcionamiento y reglas.** Autorizar carga por uploadId, limitar bytes
de streaming y extracción, tiempo y ratio de expansión; normalizar rutas
y Unicode, verificar magic bytes. Worker aislado sin red ni credenciales
productivas.

**Aceptación base.** Zip bomb, path traversal, extensiones/firmas
incompatibles y ficheros sobredimensionados se rechazan sin afectar
otros usuarios.

**Pruebas adicionales y evidencia.** Fixtures de archivo anidado,
symlink, ruta ../, extensión falsa, tamaño excedido y expansión abusiva
fallan antes de publicación. Limpiar temporal y registrar código no
sensible.

ÁREA 03 / REQUISITOS 4–6 DE 6

# Formato de distribución y versionado

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## PKG-04 · P0 \| Versionado

**Alcance.** Cambios crean nuevas versiones en revisión; nunca se
sobrescribe un paquete vendido. Mantener historial, fecha, hash y
changelog.

**Funcionamiento y reglas.** Separar producto estable y versión
inmutable; usar SemVer orientativo y hash. Actualizar puntero
currentVersion solo tras aprobación atómica. Retirar versión sin borrar
evidencia ni afectar otras versiones seguras.

**Aceptación base.** Dos versiones pueden coexistir; el comprador
recupera la versión adquirida y las actualizaciones que su licencia
permita, salvo retirada legal o de seguridad.

**Pruebas adicionales y evidencia.** Comprar v1, publicar v2, verificar
licencia y changelog; rechazar intento de sobrescribir v1. Restaurar
puntero si v2 defectuosa con rastro de auditoría.

## PKG-05 · P0 \| Dependencias y licencias

**Alcance.** Declarar bibliotecas, versiones, licencias y permisos.
Empaquetar recursos autorizados; no incluir credenciales, PII o
conexiones del autor.

**Funcionamiento y reglas.** El autor declara SBOM mínima: nombre,
versión, origen, licencia, obligación de atribución y uso. Revisar
scripts remotos, dependencias obsoletas, datos personales y secretos.
Usar fixtures sintéticos.

**Aceptación base.** El escáner y moderador verifican atribuciones y
dependencias; paquete con secreto, dato real o licencia incompatible no
se publica.

**Pruebas adicionales y evidencia.** Escáner detecta clave ficticia,
llamada externa y biblioteca no declarada; revisión rechaza hasta
corrección. Guardar informe de dependencias por hash.

## PKG-06 · P0 \| Plantilla de autor

**Alcance.** Proporcionar plantilla ZIP, ejemplo de manifiesto, prompt
de instalación y checklist de pruebas.

**Funcionamiento y reglas.** Ofrecer descarga de plantilla y asistente
con campos guiados, validación previa y ayuda contextual. Generar
manifiesto y estructura sin modificar código fuente a espaldas del
autor.

**Aceptación base.** Un creador piloto genera un paquete válido sin
editar JSON manualmente si usa el asistente; puede descargar la
plantilla sin comprar.

**Pruebas adicionales y evidencia.** Creador novel completa paquete
usando plantilla, visualiza faltantes y corrige. Prueba de ZIP generado
válido y de formulario que conserva borrador tras fallo.

ÁREA 04 / REQUISITOS 1–3 DE 6

# Experiencia pública, catálogo y descubrimiento

Navegación principal: Inicio, Explorar, Categorías, Cómo funciona,
Vender, Ayuda, Acceder. La web debe ser responsive y optimizada para
descubrimiento de productos.

## CAT-01 · P0 \| Landing pública

**Alcance.** Hero con propuesta, productos seleccionados, categorías,
explicación de compra/importación, confianza, CTA comprador y creador,
FAQ y enlaces legales.

**Funcionamiento y reglas.** Home con propuesta de valor, categorías,
destacados reales, pasos de compra e instalación, CTA de creador, FAQ y
footer legal. Estado vacío inicial y navegación responsive accesible.

**Aceptación base.** En móvil y escritorio se puede acceder a catálogo y
alta en ≤2 interacciones; no hay enlaces rotos ni testimonios ficticios.

**Pruebas adicionales y evidencia.** En 360 px y escritorio, catálogo y
alta a ≤2 interacciones; test teclado, contraste, enlaces, cookies y
ausencia de prueba social inventada.

## CAT-02 · P0 \| Listado de productos

**Alcance.** Mostrar portada, título, precio final aplicable o
indicación de impuestos, creador, valoración real, categoría y
compatibilidad.

**Funcionamiento y reglas.** Tarjeta con imagen, título, precio final
aplicable o gratuito, autor, categoría, compatibilidad y valoración si
existe. Paginación estable; estado de carga, error y vacío. Solo datos
públicos aprobados.

**Aceptación base.** Solo aparecen versiones publicadas y habilitadas en
país del usuario; borradores, retirados y bloqueados nunca aparecen.

**Pruebas adicionales y evidencia.** Suspender versión durante listado y
recargar: desaparece; invalidar caché y bloquear checkout directo
inmediatamente. Test de orden estable sin filas duplicadas.

## CAT-03 · P0 \| Búsqueda y filtros

**Alcance.** Búsqueda textual por título/descripcion/etiquetas; filtros
categoría, precio, tipo, idioma, plan compatible; orden por relevancia,
fecha y precio.

**Funcionamiento y reglas.** Búsqueda de título, descripción, autor y
etiquetas con normalización de acentos; filtros de categoría, precio,
idioma, plan y orden; URL reproducible. Paginación por cursor o página
con límites.

**Aceptación base.** Consulta conocida devuelve producto esperado;
combinar filtros conserva selección en URL, paginación y estado vacío;
resultados excluyen suspendidos.

**Pruebas adicionales y evidencia.** Buscar 'gestión'/'gestion',
combinar filtros, volver atrás y probar caracteres especiales; no SQL
injection ni borradores en respuesta. Mostrar mensaje y limpiar filtros
en vacío.

ÁREA 04 / REQUISITOS 4–6 DE 6

# Experiencia pública, catálogo y descubrimiento

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## CAT-04 · P0 \| Ficha de producto

**Alcance.** Título, galería, descripción, caso de uso, funcionalidades,
demo estática/vídeo, precio total, vendedor y condición profesional,
versión, requisitos, licencia, soporte, política legal y CTA.

**Funcionamiento y reglas.** Ficha contiene galería, demo no ejecutable
inicialmente, funcionalidades, formato, plan probado, fecha, versión,
licencia, precio con IVA, identidad comercial, soporte y devolución. CTA
condicionado a disponibilidad.

**Aceptación base.** Todos los campos obligatorios visibles antes de
comprar; no se muestra código comercial ni URL privada; producto
incompatible se identifica claramente.

**Pruebas adicionales y evidencia.** Antes de pagar se ven requisitos y
vendedor; producto retirado devuelve página informativa sin compra.
Inspección red/HTML confirma ausencia de ZIP o URL privada.

## CAT-05 · P0 \| Perfil público del creador

**Alcance.** Nombre comercial, bio, enlaces permitidos, identidad
comercial exigible, catálogo, valoraciones verificadas y contacto por
canal seguro.

**Funcionamiento y reglas.** Perfil con nombre público, bio, enlaces
permitidos, catálogo y métricas verificadas. Separar identidad comercial
legal de KYC privado; moderar enlaces y contenido.

**Aceptación base.** No expone documentos KYC ni datos privados; solo
muestra productos activos y datos comerciales autorizados.

**Pruebas adicionales y evidencia.** Prueba de consulta anónima: no
email privado, IBAN ni documento. Vendedor suspendido no muestra
productos a la venta; datos legalmente exigidos permanecen según
política.

## CAT-06 · P1 \| Favoritos y recomendaciones

**Alcance.** Guardar favoritos y mostrar relacionados sin perfiles
invasivos; ofertas patrocinadas identificadas.

**Funcionamiento y reglas.** Guardar favoritos por userId/productId;
ranking orgánico documentado y etiquetas de promoción. No usar
información de compra privada en público.

**Aceptación base.** Favoritos persisten por usuario; recomendaciones
nunca muestran productos retirados ni confunden anuncios con resultados
orgánicos.

**Pruebas adicionales y evidencia.** Usuario A no lee favoritos de B;
producto retirado aparece como no disponible o desaparece según diseño.
Sin consentimiento cuando sea necesario, no personalizar.

ÁREA 05 / REQUISITOS 1–3 DE 6

# Identidad, cuentas y permisos

Unificar identidad, distinguir perfiles comerciales y aplicar
autorización en servidor. La autenticación no implica autorización sobre
compras, versiones o expedientes.

## IAM-01 · P0 \| Registro y sesión

**Alcance.** Email verificado, login, recuperación, cambio de correo y
cierre de sesión; contraseña gestionada por proveedor o magic link.
Aceptación de términos versionada.

**Funcionamiento y reglas.** Registro por email, verificación, login,
recuperación y cierre. Usar proveedor Auth; tokens en cookies seguras y
rotación; redirigir a ruta original validada. Confirmación comercial
solo tras verificar.

**Aceptación base.** No se activa sesión comercial con correo sin
verificar; enlace caducado o reutilizado falla; logout invalida sesión
según política.

**Pruebas adicionales y evidencia.** Probar token vencido, reutilizado,
email existente y redirección externa; respuestas no enumeran cuentas.
Revocación de sesión y reautenticación verificadas.

## IAM-02 · P0 \| Gestión de cuenta

**Alcance.** Editar nombre, preferencias, idioma, país, datos de
facturación y consentimientos; comprador puede solicitar exportación y
baja.

**Funcionamiento y reglas.** Pantalla perfil, idioma, email,
preferencias, historial y solicitud de privacidad. Cambio de email
verifica nuevo y notifica anterior; roles y KYC no se editan desde
perfil.

**Aceptación base.** La modificación exige sesión válida y
reautenticación para datos sensibles; exportación y baja se tramitan con
excepciones legales documentadas.

**Pruebas adicionales y evidencia.** Intento sin sesión o con sesión
antigua en cambio sensible exige autenticación. Exportación no incluye
terceros; cierre conserva solo datos con obligación legal documentada.

## IAM-03 · P0 \| Permisos

**Alcance.** RBAC más ownership/RLS en base de datos. Separar
moderación, soporte, finanzas y administración; principio de menor
privilegio.

**Funcionamiento y reglas.** Aplicar autorización en servidor y RLS de
PostgreSQL, no solo en botones. Definir owner_id por entidad; service
role aislado en backend. Revisar endpoints, storage y exportaciones.

**Aceptación base.** Intento de leer pedidos, archivos o borradores de
otro usuario por ID devuelve 403/404; pruebas RLS cubren todos los
roles.

**Pruebas adicionales y evidencia.** Cambiar UUID de pedido, ticket,
producto y descarga devuelve 403/404. Tests de acceso cruzado con dos
cuentas y roles combinados; sin bypass de service key.

ÁREA 05 / REQUISITOS 4–6 DE 6

# Identidad, cuentas y permisos

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## IAM-04 · P0 \| Administración segura

**Alcance.** MFA obligatorio para roles internos; creador requiere
MFA/reauth para cambiar datos de pagos cuando el proveedor lo admita.

**Funcionamiento y reglas.** Alta interna por invitación controlada,
MFA, mínimos permisos y caducidad de elevación. Separar soporte,
moderación y finanzas; break-glass protegido y auditado.

**Aceptación base.** No se accede a administración sin MFA; cambios
sensibles generan alerta y audit log; no se puede autoasignar un rol.

**Pruebas adicionales y evidencia.** Admin sin MFA no entra; operador no
puede concederse admin. Simular revocación, exportación masiva y cambio
de rol; alerta y registro completo.

## IAM-05 · P0 \| Protección de abuso

**Alcance.** Rate limit en login, recuperación, reseñas, checkout y
descargas; protección bot adaptativa; mensajes de error no enumeran
cuentas.

**Funcionamiento y reglas.** Rate limit por identidad/IP y endpoint;
límites más estrictos en auth, cotización, descarga y carga. CAPTCHA
adaptativo accesible cuando necesario; bloquear abuso sin enumeración.

**Aceptación base.** Pruebas de fuerza bruta activan limitación sin
revelar existencia del email; se restaura acceso tras ventana
configurada.

**Pruebas adicionales y evidencia.** Prueba de ráfaga recibe 429 y
Retry-After; usuarios legítimos de otra sesión siguen operando. Revisar
recuperación y falsos positivos.

## IAM-06 · P0 \| Suspensión y cierre

**Alcance.** Bloquear cuentas fraudulentas con motivo, alcance y
recurso; preservar registros y acceso legítimo a compras cuando sea
viable.

**Funcionamiento y reglas.** Estados active, suspended, closed;
suspender venta y acceso según causa, sin anular automáticamente
derechos de compradores. Cierre inicia flujo de retención, pagos y
reclamaciones pendientes.

**Aceptación base.** Suspender vendedor impide nuevas ventas y protege
investigación; decisiones y acciones quedan auditadas; el comprador
recibe comunicación apropiada.

**Pruebas adicionales y evidencia.** Vendedor suspendido no abre
checkout nuevo; comprador conserva versión segura si procede. Auditoría,
notificación y proceso de apelación trazables.

ÁREA 06 / REQUISITOS 1–3 DE 6

# Portal del creador y alta comercial

El portal de vendedor debe permitir publicar, mantener productos y
controlar ingresos. El lanzamiento inicial exige vendedores
profesionales verificados, no venta anónima.

## VEN-01 · P0 \| Onboarding

**Alcance.** Flujo: perfil comercial, país, condición profesional,
identificación fiscal y datos requeridos, contrato del vendedor y
verificación mediante proveedor de pagos.

**Funcionamiento y reglas.** Wizard: datos de negocio, residencia,
acuerdo vendedor, onboarding alojado por PSP y consulta de requisitos.
Persistir identificador externo y estados, no documentos bancarios
innecesarios.

**Aceptación base.** Solo estado verified/charges_enabled según flujo
aprobado habilita publicación comercial; estados pendiente/rechazado
informan acción requerida.

**Pruebas adicionales y evidencia.** Cuenta incomplete o restricted no
vende; callback de navegador no activa cuenta. Actualización verificada
del PSP habilita según matriz; probar pérdida de capacidad tras alta.

## VEN-02 · P0 \| Panel del creador

**Alcance.** Resumen de productos, estados de revisión, ventas, saldo
pendiente/disponible, reembolsos, disputas y próximos pagos según
proveedor.

**Funcionamiento y reglas.** Dashboard por periodo: pedidos pagados,
devoluciones, base, comisión, costes, saldo pendiente/disponible y
payouts. Mostrar zona horaria, filtros, fuente y fecha de actualización.

**Aceptación base.** Totales concilian con ledger; ningún creador ve
ingresos de terceros; se distinguen ventas brutas, impuestos, comisiones
y neto.

**Pruebas adicionales y evidencia.** Comparar datos de dos ventas y un
reembolso con ledger; suma exacta y aislamiento. Fallo de consulta
muestra error, no cero falso.

## VEN-03 · P0 \| Editor de producto

**Alcance.** Wizard con metadata, precio, categoría, imágenes,
requisitos de Claude, instrucciones, licencia, soporte, declaración de
derechos y ZIP.

**Funcionamiento y reglas.** Wizard: información, categoría, medios,
licencia/precio, compatibilidad, ZIP, pruebas y vista previa.
Autoguardado, validación servidor y aceptación contractual versionada.
Submit crea revisión.

**Aceptación base.** Puede guardar borrador y reanudar; validación por
paso y previsualización; publicar solo tras todos los campos y
verificaciones.

**Pruebas adicionales y evidencia.** Cerrar y reabrir borrador sin
pérdida; campo obligatorio y ZIP no aprobado impiden submit. Dos
ediciones concurrentes detectan conflicto mediante versión de fila.

ÁREA 06 / REQUISITOS 4–6 DE 6

# Portal del creador y alta comercial

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## VEN-04 · P0 \| Gestión de catálogo

**Alcance.** Editar metadatos, solicitar revisión de nueva versión,
despublicar, modificar precio futuro, responder reseñas y avisos.

**Funcionamiento y reglas.** Lista de productos con estado, revisión,
visitas/ventas y acciones editar, nueva versión, despublicar. Campos
críticos pasan por revisión; precio versionado tras validación y aviso.

**Aceptación base.** La edición crítica vuelve a revisión; cambio de
precio no altera pedidos previos; despublicar no elimina compras
anteriores.

**Pruebas adicionales y evidencia.** Producto live sigue mostrando
versión aprobada mientras v2 pendiente. Cambiar precio afecta nuevas
cotizaciones; despublicar bloquea venta y preserva pedidos previos.

## VEN-05 · P0 \| Liquidaciones y documentos

**Alcance.** Historial por periodo, detalle de ventas, ajustes,
comisiones, informes descargables CSV y documentos fiscales según
modelo.

**Funcionamiento y reglas.** Vista de movimientos y liquidaciones por
estado, exportación CSV segura contra fórmulas, documento fiscal según
modelo aprobado. Enlace a configuración del PSP y requisitos pendientes.

**Aceptación base.** CSV suma igual al ledger en céntimos; fechas,
moneda, ID de pago y estado permiten trazabilidad hasta proveedor.

**Pruebas adicionales y evidencia.** Exportar periodo con devolución y
payout fallido; totales en céntimos coinciden y no hay datos de otros
vendedores. Mostrar estado real, no fecha garantizada.

## VEN-06 · P0 \| Soporte y obligaciones

**Alcance.** El vendedor recibe incidencias del producto, requisitos de
corrección y plazos, sin acceder a datos de pago ni PII innecesaria.

**Funcionamiento y reglas.** El creador accede a tickets de su producto
con datos mínimos, responde, propone corrección y sube actualización a
revisión. Plataforma mantiene responsabilidad de atención contractual.

**Aceptación base.** Puede responder en ticket asignado; vencimiento
escala a soporte; retirada o reembolso se aplica conforme a política y
ley.

**Pruebas adicionales y evidencia.** Ticket asignado vence y escala;
creador no accede a PII innecesaria ni inicia reembolso sin permiso.
Cambio de versión sigue moderación.

ÁREA 07 / REQUISITOS 1–3 DE 6

# Ingesta, revisión y moderación

Separar archivos en cuarentena de los publicados. Los vendedores no
pueden aprobar sus propios productos; moderadores no pueden modificar
importes del ledger.

## MOD-01 · P0 \| Pipeline de carga

**Alcance.** Servidor emite URL firmada para cuarentena; al completar,
valida tamaño, checksum, contenido y ejecuta análisis asíncrono en
entorno aislado.

**Funcionamiento y reglas.** Crear uploadId de un solo propósito, PUT
firmado a cuarentena, finalización por backend que verifica tamaño/hash,
job de análisis y resultado. Expiración y limpieza de cargas huérfanas.

**Aceptación base.** Carga parcial, duplicada o maliciosa no genera
versión pública; una carga correcta produce estado scanned con informe y
hash.

**Pruebas adicionales y evidencia.** Repetir finalize devuelve mismo
job; objeto ausente o distinto se rechaza; fallo worker reintenta sin
pasar a público. Revisar límites de consumo.

## MOD-02 · P0 \| Análisis de seguridad

**Alcance.** Escaneo malware, secretos, PII, dependencias, XSS, URLs
externas y comportamiento exfiltrador; revisión manual ante señales. Sin
ejecutar código en servidor web.

**Funcionamiento y reglas.** Inspección de ZIP, malware, secretos,
dependencias, HTML/JS y llamadas de red; revisar también PROMPT.md por
instrucciones de exfiltración o escalada. Aislar análisis y limitar
recursos.

**Aceptación base.** Muestras de test maliciosas se bloquean; falso
positivo puede revisarse con evidencia, nunca mediante bypass
automático.

**Pruebas adicionales y evidencia.** Fixtures controlados detectados;
escáner no disponible deja estado pending/failed, nunca approved.
Excepción justificada con dos revisores y solo si riesgo permitido.

## MOD-03 · P0 \| Revisión funcional

**Alcance.** Moderador comprueba ficha, derechos, instrucciones,
compatibilidad e instalación independiente según TESTS.md.

**Funcionamiento y reglas.** Moderador revisa metadatos, derechos,
capturas, licencia y prueba funcional desde cuenta independiente;
comparar hash del ZIP probado con candidato. Checklist de accesibilidad
y seguridad.

**Aceptación base.** Para aprobar debe existir registro de pruebas,
checklist completo, actor y fecha. Rechazo tiene causas y opción de
subsanar.

**Pruebas adicionales y evidencia.** No aprobar sin evidencia asociada
al hash; rechazo con código y texto accionable. Reenvío crea revisión
nueva; un moderador no aprueba su propio producto.

ÁREA 07 / REQUISITOS 4–6 DE 6

# Ingesta, revisión y moderación

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## MOD-04 · P0 \| Estados de publicación

**Alcance.** draft → submitted → scanning → review → approved →
published; rejected/changes_requested, suspended, archived. Transiciones
controladas.

**Funcionamiento y reglas.** Estados
draft→uploaded→scanning→review→approved→published;
rejected/quarantined/withdrawn/superseded separados. Transiciones con
actor, motivo, precondición y versión de fila.

**Aceptación base.** No es posible publicar directamente desde draft;
cambiar ZIP genera nueva versión; historial de transición inmutable.

**Pruebas adicionales y evidencia.** Intentar draft→published o publicar
ZIP modificado devuelve conflicto. Aprobar simultáneamente dos versiones
no crea dos currentVersion; log de transición íntegro.

## MOD-05 · P0 \| Denuncias y propiedad intelectual

**Alcance.** Botón reportar por producto, formulario público para
titulares, registro, evaluación, retirada, decisión motivada y recurso
según normativa.

**Funcionamiento y reglas.** Formulario de denuncia con URL/ID, motivo,
evidencia, contacto cuando proceda y acuse. Clasificar riesgo urgente,
preservar prueba, revisar, notificar decisión y vía de recurso
aplicable.

**Aceptación base.** Denuncia válida obtiene acuse y ID; moderador puede
suspender versión, preservar evidencia y notificar vendedor/compradores
afectados.

**Pruebas adicionales y evidencia.** Simular denuncia IP y
vulnerabilidad: retiro rápido, checkout bloqueado, evidencia preservada,
aviso pertinente. No publicar datos del denunciante.

## MOD-06 · P0 \| Contenido prohibido

**Alcance.** Política de productos: malware, fraude, exfiltración,
infracciones IP, datos personales, herramientas ilegales o de alto
riesgo sin aprobación.

**Funcionamiento y reglas.** Política pública: prohibir malware, robo de
datos, infracción IP, engaño, contenidos ilegales y herramientas que
requieran credenciales de terceros. Revisar categoría de alto riesgo;
MVP excluye usos regulados sensibles sin evaluación.

**Aceptación base.** Casos de prueba prohibidos no se publican; política
se acepta al alta y publicación; incumplimiento reiterado activa
suspensión revisable.

**Pruebas adicionales y evidencia.** Corpus de moderación incluye
producto permitido, infractor y ambiguo; el último se escala. Sanción
proporcional, notificación y revisión registradas.

ÁREA 08 / REQUISITOS 1–3 DE 6

# Checkout, pedidos y compra

MVP: checkout de un producto por vendedor, cuenta verificada, EUR,
tarjeta y métodos compatibles con proveedor; no carrito multivendedor.
Nunca almacenar PAN/CVV.

## ORD-01 · P0 \| Resumen contractual

**Alcance.** Antes de pagar, mostrar producto/versión, licencia,
identidad del proveedor, precio total e impuestos, requisitos, soporte,
condiciones y derechos aplicables.

**Funcionamiento y reglas.** Checkout muestra identidad proveedor,
producto/version/licencia, compatibilidad, total EUR, impuesto,
condiciones, entrega, garantía y soporte. Consentimiento específico de
suministro inmediato cuando proceda, no premarcado.

**Aceptación base.** El importe en checkout coincide con cotización de
servidor; el botón comunica obligación de pago; se registra versión de
textos aceptados.

**Pruebas adicionales y evidencia.** Capturar versión y timestamp de
textos, acción afirmativa y total; si falta consentimiento necesario
aplicar ruta legal aprobada, no negar derechos. Verificar botón de pago
inequívoco.

## ORD-02 · P0 \| Creación del pedido

**Alcance.** Servidor valida disponibilidad, precio y país; crea orden
pending con snapshot inmutable y clave idempotente; sesión de Stripe
Checkout vinculada.

**Funcionamiento y reglas.** Servidor calcula quoteId con TTL 15 min
propuesto, snapshot de precio, país, licencia y vendedor. Crear pedido
pending con idempotency key por intento; bloquear compra de producto no
vendible.

**Aceptación base.** Manipular importe/ID desde cliente no cambia
precio; doble clic no crea cargos duplicados; cotización expirada
requiere confirmar nuevo precio.

**Pruebas adicionales y evidencia.** Manipular total o descuento,
expirar quote, doble clic y suspensión concurrente; no cargo incorrecto.
Validar disponibilidad inmediatamente antes de iniciar sesión PSP.

## ORD-03 · P0 \| Confirmación del pago

**Alcance.** Webhook firmado y verificación de cuenta, divisa, importe y
referencia; pago confirmado en transacción concede licencia y genera
ledger.

**Funcionamiento y reglas.** Validar firma webhook sobre raw body,
persistir eventId y cuenta, consultar estado autorizado y comprobar
importe/moneda. Transacción DB: marcar paid, crear entitlement, asiento
y outbox.

**Aceptación base.** Visitar URL de éxito sin pago no concede acceso.
Eventos repetidos o desordenados no duplican licencia, pedido ni
comisión.

**Pruebas adicionales y evidencia.** URL success manipulada no otorga
acceso; webhook duplicado y fuera de orden no duplica registros. Pago
confirmado sin redirect sigue disponible en biblioteca.

ÁREA 08 / REQUISITOS 4–6 DE 6

# Checkout, pedidos y compra

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## ORD-04 · P0 \| Estados y errores

**Alcance.** pending, processing, paid, failed, canceled, expired;
devolución parcial/total y disputa como estados relacionados
independientes.

**Funcionamiento y reglas.** Pedido y pago tienen estados separados:
pending, requires_action, paid, failed, expired, refund_pending,
refunded, disputed. Pantalla permite consultar/reintentar con nuevo
intento sin perder orden.

**Aceptación base.** Pago fallido no concede licencia; usuario puede
reintentar sin doble cargo; proceso pendiente muestra estado y se
reconcilia automáticamente.

**Pruebas adicionales y evidencia.** Simular 3DS cancelado, timeout,
pago tardío y cierre de pestaña. Reconciliación recupera confirmado;
intento nuevo no inicia si el previo está pagado o incierto.

## ORD-05 · P0 \| Confirmación duradera

**Alcance.** Enviar email transaccional con recibo, versión, licencia,
importe, proveedor, derechos, consentimientos y enlace a biblioteca;
factura según rol fiscal.

**Funcionamiento y reglas.** Generar recibo y documento fiscal según
modelo, email con enlace a cuenta sin ZIP firmado. Outbox con reintento
y DLQ; pantalla muestra estado incluso si correo falla.

**Aceptación base.** Email se reintenta ante fallo sin revertir pago;
comprador descarga documento desde cuenta; ninguna URL privada queda
expuesta en logs.

**Pruebas adicionales y evidencia.** Proveedor correo caído: compra y
entitlement persisten, email reintenta; documento descargable con
autenticación. No PII en logs ni enlaces temporales en correo.

## ORD-06 · P0 \| Duplicados y gratuitos

**Alcance.** Advertir si ya posee la licencia; productos gratuitos se
adquieren por orden de importe cero sin Stripe, con licencia registrada.

**Funcionamiento y reglas.** Verificar entitlement existente para
licencia antes de pagar; compra de upgrade solo si se define SKU
distinto. Gratis usa mismo control de licencia y disponibilidad sin PSP.

**Aceptación base.** La adquisición repetida no duplica cobros por
error; artículo gratuito genera entitlement trazable y descarga sin
datos de tarjeta.

**Pruebas adicionales y evidencia.** Repetir adquisición gratis y pago
en dos pestañas; unicidad de derecho y ausencia de doble cargo
accidental. Producto gratis registra versión y aceptación.

ÁREA 09 / REQUISITOS 1–3 DE 6

# Pagos, comisiones, impuestos y liquidaciones

Stripe Connect es la opción propuesta, no una solución fiscal por sí
sola. Antes de implementar producción, asesoría valida vendedor
contractual, sujeto pasivo, responsabilidad de disputas y tipo de
charge. \[4–6\]

## PAY-01 · P0 \| Flujo económico

**Alcance.** Comparar direct/destination/separate charges según
contrato. Propuesta operativa: una compra por vendedor, reparto
calculado en servidor; activar solo modalidad aprobada.

**Funcionamiento y reglas.** Seleccionar modalidad Connect mediante ADR
legal/finanzas; modelar cobro, fee, transferencia y payout como eventos
separados. No asumir que PSP es merchant of record. Habilitar cuenta y
capacidades según modo.

**Aceptación base.** Diagrama de flujos y responsabilidad aprobado por
finanzas/legal; prueba sandbox de cobro, comisión, transferencia,
devolución y disputa completa.

**Pruebas adicionales y evidencia.** Sandbox muestra quién cobra y
soporta disputa/refund en el modo elegido; informe de flujos y contrato
coherentes. Bloquear producción hasta dictamen.

## PAY-02 · P0 \| Cálculo económico

**Alcance.** Importes enteros en céntimos; congelar precio base,
descuento, IVA, comisión, fee procesador, neto y versión de tarifa. Ej.:
base 20 €, comisión 4 €, vendedor 16 € antes de costes adicionales.

**Funcionamiento y reglas.** Usar enteros en céntimos y tasa en basis
points, redondeo explícito por partida. Snapshot con base, IVA,
comisión, fee real, devolución y neto. Distinguir estimado vs liquidado.

**Aceptación base.** Suma de partidas coincide con total y no hay
redondeo incoherente; IVA y fees no se tratan como ingreso de
plataforma.

**Pruebas adicionales y evidencia.** Probar 19,99 EUR, base 20 EUR,
descuento cero, devolución parcial y cambio de tarifa. La suma de
base+IVA=total y el reparto concilia con PSP; sin float.

## PAY-03 · P0 \| Ledger

**Alcance.** Libro auxiliar append-only con asientos compensatorios:
cobro, impuesto, comisión, saldo vendedor, fee, transferencia,
devolución y disputa; referencia de proveedor única.

**Funcionamiento y reglas.** JournalEntry con eventId, cuenta, moneda,
líneas débito/crédito, referencia y timestamp; no update/delete de
asientos. Ajustes compensatorios autorizados y periodos cerrados.

**Aceptación base.** Cada movimiento tiene contrapartida y moneda; saldo
por vendedor cuadra con transacciones; reembolso no borra el original.

**Pruebas adicionales y evidencia.** Cada asiento balancea a cero por
moneda; duplicar evento no crea asiento. Simular reembolso y disputa;
saldo derivado y auditoría reconstruibles.

ÁREA 09 / REQUISITOS 4–6 DE 6

# Pagos, comisiones, impuestos y liquidaciones

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## PAY-04 · P0 \| Payouts y reservas

**Alcance.** Mostrar estado del proveedor, retenciones, saldo negativo y
liquidaciones. Política de disponibilidad y reservas aprobada; no
prometer fecha no confirmada.

**Funcionamiento y reglas.** Separar saldo pendiente, disponible,
reservado, transferido y payout bancario; política de reservas y
negativos aprobada. PSP controla calendario; mostrar estado y acción de
verificación.

**Aceptación base.** Cuenta no verificada no cobra; fallo de payout
genera alerta y pasos de resolución; ajustes manuales requieren doble
aprobación.

**Pruebas adicionales y evidencia.** Payout fallido no se marca pagado;
vendedor restringido no recibe liquidación nueva. Reserva/ajuste manual
con doble aprobación; alerta y conciliación.

## PAY-05 · P0 \| Conciliación

**Alcance.** Job diario compara ledger, órdenes, balance transactions,
transfers, refunds y payouts; diferencias generan excepción, no ajustes
silenciosos.

**Funcionamiento y reglas.** Importar transacciones proveedor con
paginación y ventana solapada; comparar IDs, importes, moneda, fees,
refunds, transfers y payouts. Clasificar pendientes legítimos vs
diferencia real.

**Aceptación base.** Prueba con webhook perdido detecta diferencia;
reejecución idempotente la resuelve; finanzas exporta informe con
incidencias abiertas.

**Pruebas adicionales y evidencia.** Omitir webhook, duplicar evento y
simular fee discrepante. Job repetido no duplica; excepción queda
asignada y cierre exige evidencia, nunca editar saldo.

## PAY-06 · P0 \| Fiscalidad y facturación

**Alcance.** Determinar art. 9 bis IVA, posible proveedor presunto, OSS
si procede, IVA B2B/B2C, pruebas de localización, facturas,
rectificativas y obligaciones DAC7 si aplican.

**Funcionamiento y reglas.** Definir proveedor contractual, IVA servicio
electrónico y art. 9 bis, B2C/B2B, territorios especiales, localización,
OSS, numeración/rectificación, DAC7 aplicabilidad y obligaciones
españolas de facturación.

**Aceptación base.** Asesor fiscal firma matriz país/cliente/vendedor y
casos de prueba; factura correcta y numerada; países no configurados no
compran.

**Pruebas adicionales y evidencia.** Matriz firmada para
península/Baleares y territorios excluidos o tratados; probar factura y
rectificativa, tipo de cliente no admitido bloqueado. PSP no sustituye
asesoría.

ÁREA 10 / REQUISITOS 1–3 DE 6

# Biblioteca, descarga e instalación

La compra genera un derecho de acceso (entitlement), no una dependencia
del enlace original de Claude. El código comprado puede copiarse: no se
promete DRM imposible.

## LIB-01 · P0 \| Biblioteca del comprador

**Alcance.** Lista de productos adquiridos, fecha, versión, licencia,
estado, actualizaciones, factura y enlace de soporte.

**Funcionamiento y reglas.** Ruta /account/library con pedidos,
búsqueda, versión adquirida, actualizaciones, estado, licencia y acceso
a documento/soporte. No depende de disponibilidad del catálogo público.

**Aceptación base.** Solo se muestran compras del usuario; los productos
despublicados ordinariamente mantienen acceso conforme al contrato.

**Pruebas adicionales y evidencia.** Comprar, despublicar normalmente y
entrar desde otra sesión del comprador; acceso continúa según contrato.
Usuario ajeno no enumera IDs ni facturas.

## LIB-02 · P0 \| Descarga autorizada

**Alcance.** Servidor verifica entitlement y versión disponible; emite
URL firmada de vida corta (propuesta 5 min), objeto privado, hash y
nombre seguro.

**Funcionamiento y reglas.** POST descarga autentica y autoriza cada
petición; firma GET de objeto aprobado por 5 min, no almacena URL en
logs; cabecera attachment y no-store. URL firmada es bearer: si se
comparte, funciona hasta expirar; revocación inmediata requiere proxy.

**Aceptación base.** Un usuario no autorizado no puede obtener una URL
nueva; URL expirada falla; una URL vigente entrega los bytes cuyo
SHA-256 coincide. Una URL emitida puede compartirse hasta expirar.

**Pruebas adicionales y evidencia.** Prueba de usuario ajeno antes de
emisión falla, URL caducada falla, bytes coinciden con hash. Revocar
impide nuevas URLs y verificar ventana residual; documentar límite real.

## LIB-03 · P0 \| Guía de importación

**Alcance.** Mostrar pasos numerados, requisitos, prompt copiable,
archivos necesarios, prueba inicial y solución a errores; no pedir
credenciales Claude.

**Funcionamiento y reglas.** Mostrar guía asociada al versionId:
requisitos, extraer localmente, archivos admitidos, prompt copiable,
fixture, recuperación y contacto. No enviar ZIP a Claude salvo capacidad
validada; no abrir cuentas del usuario.

**Aceptación base.** El comprador completa el flujo en cuenta
independiente; documentación coincide con versión descargada y no
promete importación automática.

**Pruebas adicionales y evidencia.** Usuario sigue instrucciones y pasa
fixture en cuenta independiente; versión incorrecta o adjunto no
soportado lleva a ayuda específica. Verificar desktop y móvil solo si
soportados.

ÁREA 10 / REQUISITOS 4–6 DE 6

# Biblioteca, descarga e instalación

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## LIB-04 · P0 \| Actualizaciones

**Alcance.** Notificar versiones aprobadas incluidas por licencia,
mostrar changelog y descargar versión nueva o anterior permitida.

**Funcionamiento y reglas.** Calcular elegibilidad por licencia y fecha,
no por currentVersion sin comprobar. Changelog, requisitos modificados,
aviso transaccional y opción de volver a versión segura anterior.

**Aceptación base.** Versión nueva no sustituye silenciosamente la
instalada; se conserva trazabilidad de descargas y derechos;
actualización incompatible queda etiquetada.

**Pruebas adicionales y evidencia.** Comprar v1 y publicar v2: comprador
elegible recibe aviso y selecciona versión; no elegible ve condiciones
sin descargar. Versión en cuarentena no disponible.

## LIB-05 · P0 \| Revocación y retirada

**Alcance.** Por devolución total, fraude o seguridad, gestionar acceso
futuro según contrato/ley; avisar de vulnerabilidades y alternativa o
remedio.

**Funcionamiento y reglas.** Clasificar retiro comercial, fraude,
devolución total, IP y seguridad. Bloquear nuevas URLs afectadas,
revocar derecho cuando corresponda, preservar evidencia, avisar y
ofrecer remedio; no se puede borrar copia local.

**Aceptación base.** URL nueva no se emite si revocada; se explica que
no puede borrarse una copia local ya descargada; retirada de seguridad
notifica afectados.

**Pruebas adicionales y evidencia.** Retiro ordinario conserva acceso;
retiro crítico bloquea descarga. Probar devolución parcial según regla
aprobada, links ya emitidos y notificación a compradores.

## LIB-06 · P0 \| Medición de instalación

**Alcance.** Botón voluntario «Instalado correctamente» / «Necesito
ayuda», sin acceso a conversaciones ni cuentas Claude.

**Funcionamiento y reglas.** Registrar instalación declarada por
versionId y usuario con timestamp, opción de cambiar resultado o abrir
ticket. No recopilar conversaciones, prompts privados ni telemetría de
Claude.

**Aceptación base.** Se registra resultado declarado, no se confunde
descarga con instalación; usuario puede abrir ticket vinculado a la
versión.

**Pruebas adicionales y evidencia.** Descarga no incrementa
instalaciones; botón repetido no duplica usuario/versión. Dashboard
muestra denominador de respuestas y desconocidos.

ÁREA 11 / REQUISITOS 1–3 DE 6

# Confianza, reseñas, soporte y devoluciones

La confianza es parte del producto. No debe depender de soporte informal
por email ni de que el creador responda siempre.

## SUP-01 · P0 \| Reseñas verificadas

**Alcance.** Una reseña por producto y usuario con adquisición válida,
1–5 estrellas, texto moderable, edición y respuesta del creador. Indicar
criterio de verificación.

**Funcionamiento y reglas.** Permitir valoración 1–5 y texto a comprador
elegible; una por producto/usuario, edición auditada, respuesta de autor
y denuncia. Indicar cómo se verifica; separar adquisición gratuita de
pago.

**Aceptación base.** Sin compra/adquisición válida no se publica reseña
verificada; promedio se recalcula; no se ocultan críticas legítimas por
ser negativas.

**Pruebas adicionales y evidencia.** Sin derecho no publica; media
correcta tras edición y moderación. No eliminar reseña negativa por
nota; contenido abusivo se oculta con motivo y revisión.

## SUP-02 · P0 \| Centro de ayuda

**Alcance.** FAQ pública, guía de instalación, incidencias conocidas,
condiciones, formulario de contacto, canal de vulnerabilidades y estado
del servicio.

**Funcionamiento y reglas.** Centro ayuda por categorías con búsqueda,
guía por versión, contacto, estado servicio y reporte vulnerabilidad.
Accesible sin sesión cuando corresponda y sin divulgar datos de pedidos.

**Aceptación base.** Usuario encuentra ayuda desde ficha, checkout y
biblioteca; el formulario devuelve número de caso y confirmación.

**Pruebas adicionales y evidencia.** Desde ficha, checkout y biblioteca
llegar a ayuda; enviar formulario con rate limit y acuse. Test de
accesibilidad, enlace roto y búsqueda sin resultados.

## SUP-03 · P0 \| Tickets

**Alcance.** Clasificación compra, descarga, compatibilidad, seguridad,
fiscalidad, desistimiento y reembolso; estados
open/assigned/waiting/resolved/closed.

**Funcionamiento y reglas.** Ticket con actor, orderId/versionId
opcional, prioridad, categoría, estado, mensajes y adjuntos privados
escaneados; asignación, SLA y escalado. El vendedor ve solo casos
asignados y datos mínimos.

**Aceptación base.** El usuario ve su caso y conversación; soporte
asigna responsable y SLA; adjuntos se escanean y permisos impiden
lectura de terceros.

**Pruebas adicionales y evidencia.** Dos usuarios no acceden a tickets
cruzados; adjunto malicioso se bloquea. Cambio estado y reapertura
auditados, notificaciones no incluyen datos sensibles.

ÁREA 11 / REQUISITOS 4–6 DE 6

# Confianza, reseñas, soporte y devoluciones

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## SUP-04 · P0 \| Desistimiento y conformidad

**Alcance.** Gestionar desistimiento legal, fallos de suministro, falta
de conformidad, corrección, reducción o resolución según caso. No usar
prohibición general de reembolso.

**Funcionamiento y reglas.** Distinguir desistimiento, no suministro,
falta de conformidad, corrección, reducción y resolución. Registrar
fecha, consentimiento, evidencia, plazo y decisión; ofrecer función
online y acuse duradero según vigencia aplicable.

**Aceptación base.** Casos de prueba con consentimiento ausente,
producto no conforme y retiro válido siguen su ruta legal; rechazo
motivado y posibilidad de reclamación.

**Pruebas adicionales y evidencia.** Probar ausencia de consentimiento,
solicitud dentro de plazo y producto incompatible; no negar
automáticamente por descarga. Legal valida matriz y textos.

## SUP-05 · P0 \| Devolución y disputa

**Alcance.** Flujo de solicitud, evaluación, aprobación, reembolso
proveedor, asientos reversos, revocación apropiada y aviso. Chargebacks
congelan saldo en riesgo según política.

**Funcionamiento y reglas.** Refund request con importe máximo restante,
motivo, aprobador, idempotency key y referencia PSP. Tras confirmación
contabilizar reversos y ajustar entitlement; disputa tiene evidencia y
fecha límite separada.

**Aceptación base.** Reembolso total/parcial y disputa ganada/perdida
cuadran; no se devuelve más de lo cobrado; no se revierte comisión dos
veces.

**Pruebas adicionales y evidencia.** Reembolso total/parcial, error PSP,
duplicado, saldo vendedor insuficiente y disputa ganada/perdida. No
doble devolución ni revocación indebida; conciliación exacta.

## SUP-06 · P0 \| SLA y escalado

**Alcance.** Propuesta: respuesta inicial ≤1 día hábil; seguridad
crítica inmediato durante cobertura definida; publicar horario y
responsable de guardia.

**Funcionamiento y reglas.** Definir horario, calendario hábil, niveles
P1 crítico/P2 bloqueo/P3 consulta, responsables y escalado; SLA inicial
propuesto un día hábil, incidentes críticos durante cobertura.

**Aceptación base.** Ticket vencido alerta y escala; reporte semanal de
tiempos; ninguna promesa 24/7 sin capacidad real.

**Pruebas adicionales y evidencia.** Reloj SLA considera calendario,
alerta antes de vencer y escala al responsable; reporte semanal de
p50/p90 y casos vencidos. No prometer 24/7 sin cobertura.

ÁREA 12 / REQUISITOS 1–3 DE 6

# Backoffice y operaciones internas

Administración separada del storefront. Acciones de alto impacto
requieren motivo, auditoría y, cuando proceda, doble aprobación.

## ADM-01 · P0 \| Dashboard de operación

**Alcance.** Colas de revisión, ventas, pagos en excepción, tickets,
fraude, catálogo y alertas; filtros y exportación con permisos.

**Funcionamiento y reglas.** Inicio interno con colas por
edad/prioridad, métricas calculadas desde fuente autorizada, filtros y
drill-down según rol. Estado de servicio y enlaces a runbooks.

**Aceptación base.** Los recuentos se contrastan con base de datos;
moderador no ve datos financieros innecesarios; accesos registrados.

**Pruebas adicionales y evidencia.** Comparar recuentos con fixtures;
finanzas no ve adjuntos KYC innecesarios, moderación no ve saldo
completo; exportaciones auditadas.

## ADM-02 · P0 \| Gestión de usuarios

**Alcance.** Buscar por ID/correo autorizado, verificar estado,
suspender, reactivar y tramitar derechos. No ofrecer login como usuario
sin controles.

**Funcionamiento y reglas.** Ficha usuario con estado, roles, actividad
autorizada y acciones suspender/reactivar. Motivo obligatorio,
reautenticación y auditoría; prohibir lectura de tokens y suplantación
por defecto.

**Aceptación base.** Cada acción sensible solicita motivo; los cambios
se notifican según política; el operador no obtiene contraseña ni token
del usuario.

**Pruebas adicionales y evidencia.** Operador intenta ver contraseña o
rol fuera de competencia: denegado. Suspensión notifica y bloquea acción
indicada; apelación preservada.

## ADM-03 · P0 \| Administración de catálogo

**Alcance.** Editar taxonomía, etiquetas, destacados, aprobar/rechazar
versiones, retirar contenido y definir visibilidad por país.

**Funcionamiento y reglas.** CRUD de categorías/slugs con redirección,
etiquetas, destacados con fechas, revisión, retiro y visibilidad
territorial. No editar ZIP aprobado desde admin.

**Aceptación base.** Cambio de categoría no rompe URL; retirada elimina
de catálogo y checkout; versión y causa quedan registradas.

**Pruebas adicionales y evidencia.** Renombrar slug genera redirect 301;
retiro invalida caché, bloquea checkout y conserva evidencia. Vendedor
no se autoaprueba por ruta admin.

ÁREA 12 / REQUISITOS 4–6 DE 6

# Backoffice y operaciones internas

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## ADM-04 · P0 \| Administración financiera

**Alcance.** Consulta de pedidos, ledger, devoluciones, disputas,
conciliación y payouts; límites de aprobación y exportación.

**Funcionamiento y reglas.** Vista de pedido/ledger, conciliación,
disputa y refund. Doble aprobación de ajustes o importes sobre umbral
aprobado; exportación con scope y mascarado.

**Aceptación base.** No existen edición directa de saldos ni borrado de
cobros; ajuste exige asiento compensatorio y separación de funciones.

**Pruebas adicionales y evidencia.** Dos operadores distintos aprueban
ajuste; uno no completa ambos pasos. No botón de editar saldo; reintento
no duplica refund ni transferencia.

## ADM-05 · P0 \| Configuración

**Alcance.** Tarifas, países, moneda, impuestos vía motor aprobado,
límites de carga, textos legales y feature flags con vigencia y
versiones.

**Funcionamiento y reglas.** Configuración versionada con ámbito,
effective_at, valor anterior, actor y aprobación. Flags para países,
checkout, demos, tipos y comisión. Validar combinaciones incoherentes.

**Aceptación base.** Cambios dejan registro de actor, antes/después y
fecha; tarifa nueva aplica solo a nuevos pedidos; rollback de
configuración probado.

**Pruebas adicionales y evidencia.** Programar tarifa, simular rollback
y desactivar checkout; pedidos pagados y biblioteca siguen operativos.
Registrar cambio y alerta para flags críticos.

## ADM-06 · P0 \| Auditoría y CMS

**Alcance.** Log append-only para cambios sensibles; páginas de
ayuda/marketing con borrador, publicación y control de versión.

**Funcionamiento y reglas.** Audit events append-only en almacenamiento
restringido, correlationId, acción, objeto, antes/después minimizado.
CMS Markdown sanitizado, draft/review/publish y reversión.

**Aceptación base.** Auditoría incluye actor, acción, objeto, timestamp
UTC, resultado y correlación; no incluye secretos; CMS no permite HTML
arbitrario peligroso.

**Pruebas adicionales y evidencia.** Insertar HTML/script en CMS no
ejecuta; log no almacena secreto ni puede borrarse desde UI. Verificar
retención y consulta autorizada.

ÁREA 13 / REQUISITOS 1–3 DE 6

# Arquitectura, datos e integraciones

Propuesta: Next.js/TypeScript en Vercel; Supabase PostgreSQL/Auth;
Cloudflare R2 privado; worker aislado de análisis y jobs; Stripe
Connect/Checkout; Resend; GitHub Actions. Validar región, costes, cuotas
y DPA. Ningún acceso a cuenta Claude requerido.

## TEC-01 · P0 \| Topología

**Alcance.** Frontend SSR/estático para páginas públicas; API servidor
para permisos, órdenes y descargas; DB relacional; cola duradera/worker
separado para análisis, webhooks y emails.

**Funcionamiento y reglas.** Monolito modular Next.js (Vercel) +
PostgreSQL/Auth (Supabase) + R2 privado + worker aislado y cola
persistente + PSP/Resend. Frontend jamás ejecuta ZIP de vendedor; server
valida todas las mutaciones.

**Aceptación base.** Diagrama y threat model aprobados; frontend no
expone secretos de servicio; fallo de worker no pierde trabajo
pendiente.

**Pruebas adicionales y evidencia.** Diagrama de trust boundaries, ADR y
test de fallo worker; trabajo queda en cola, no se pierden pedidos.
Confirmar límites runtime y región/contratos.

## TEC-02 · P0 \| Modelo relacional

**Alcance.** users, profiles, roles, seller_accounts, products,
versions, assets, categories, licenses, orders, order_items, payments,
ledger_entries, transfers, refunds, disputes, entitlements, downloads,
reviews, tickets, reports, consents, audit_events, webhook_events, jobs.

**Funcionamiento y reglas.** Entidades separadas para usuarios, sellers,
productos/versiones, uploads, revisiones, precios, pedidos/pagos,
licencias, ledger y tickets. UUID, FK, unique, check y timestamps UTC;
no hard-delete contable.

**Aceptación base.** Migraciones reproducibles, FK/unique/check y RLS;
no hay pedidos huérfanos ni más de un entitlement activo por
compra/licencia.

**Pruebas adicionales y evidencia.** Migración vacía y desde versión
anterior; inserción huérfana, duplicado webhook o licencia no válida
falla. RLS con fixtures de dos tenants.

## TEC-03 · P0 \| API

**Alcance.** GET /products y /products/:slug; POST /seller/products,
/versions, /uploads/complete, /checkout, /webhooks/stripe, /downloads,
/refund-requests, /reports, /reviews, /tickets; endpoints admin con
RBAC.

**Funcionamiento y reglas.** API /api/v1 con DTO validados, auth,
permisos, rate limit, errores estructurados y correlationId; lista
paginada y mutaciones idempotentes. OpenAPI versionado, sin exponer
claves ni objetos privados.

**Aceptación base.** Contrato OpenAPI, validación de esquema, códigos
4xx/5xx y correlation ID; mutaciones idempotentes donde corresponda;
pruebas de contrato.

**Pruebas adicionales y evidencia.** Contract tests validan 200/201/202,
400, 401, 403/404, 409, 422, 429 y 503; retry con misma clave/payload
mismo resultado, payload distinto conflicto.

ÁREA 13 / REQUISITOS 4–6 DE 6

# Arquitectura, datos e integraciones

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## TEC-04 · P0 \| Eventos y jobs

**Alcance.** Outbox transaccional para OrderPaid, EntitlementGranted,
VersionApproved, RefundCompleted; reintentos exponenciales, dead-letter
y replay autorizado.

**Funcionamiento y reglas.** Transacción de negocio escribe outbox;
consumidor claim con lease, retry exponencial con jitter y DLQ. Webhook
inbox deduplica eventId + cuenta, procesa estado verificado; jobs tienen
timeout.

**Aceptación base.** Caída entre commit y envío no pierde evento;
consumidor tolera duplicados; job fallido aparece en cola de excepción.

**Pruebas adicionales y evidencia.** Interrumpir después del commit y
antes del envío; recuperación automática. Duplicado, worker caído y
poison message no duplican dinero ni bloquean cola entera.

## TEC-05 · P0 \| Almacenamiento

**Alcance.** Buckets quarantine/private/public-media separados, nombres
opacos, políticas mínimas, lifecycle de temporales y backups.

**Funcionamiento y reglas.** Buckets separados quarantine,
approved-private, public-media y backup. Claves opacas por
versionId/hash; copiar candidato aprobado, verificar checksum y publicar
referencia DB; limpiar huérfanos con retención.

**Aceptación base.** Un archivo no aprobado no es accesible vía CDN; se
limpia carga abandonada; metadatos/hash coinciden con versión y se
verifica recuperación.

**Pruebas adicionales y evidencia.** No acceso anónimo a ZIP;
public-media solo derivados sanitizados. Probar recuperación objeto
exacto, CORS limitado y error de firma expirada.

## TEC-06 · P0 \| Integraciones

**Alcance.** Stripe, email, almacenamiento y observabilidad mediante
adaptadores, secretos por entorno, timeouts, retry y circuit breaker
cuando proceda.

**Funcionamiento y reglas.** Adaptadores PSP, storage, email y auth con
timeout, errores tipados, retries solo seguros, circuit breaker y
correlationId. Configuración sandbox/prod separada; inventario de
versiones y cambios.

**Aceptación base.** Fallo de tercero simulado no genera doble cobro ni
pérdida de pedido; existe procedimiento de degradación y reconciliación.

**Pruebas adicionales y evidencia.** Simular PSP timeout tras cobro, R2
caído, correo 5xx y auth indisponible. No conceder acceso sin
confirmación; degradar y conciliar, mostrar mensaje accionable.

ÁREA 14 / REQUISITOS 1–3 DE 6

# Seguridad, privacidad y prevención de fraude

Objetivo: minimizar exposición de código comercial, datos personales,
fondos y cuentas. Baseline OWASP ASVS nivel 2 como referencia y pruebas
independientes antes de producción.

## SEC-01 · P0 \| Controles web

**Alcance.** TLS, HSTS, CSP restrictiva, cookies
Secure/HttpOnly/SameSite, CSRF, validación de entradas, parametrización
SQL, sanitización y SSRF protection.

**Funcionamiento y reglas.** Threat model STRIDE por superficie,
parámetros SQL, encoding, CSRF, CSP, HSTS, cookies seguras, validación
redirects, SSRF y límites. SCA/SAST/DAST en CI; revisión manual de
autorización y dinero.

**Aceptación base.** SAST/DAST y pruebas manuales no dejan hallazgos
críticos/altos sin resolver; payloads XSS/SQLi/SSRF no alcanzan recursos
protegidos.

**Pruebas adicionales y evidencia.** OWASP ASVS como baseline propuesto;
ningún hallazgo crítico/alto abierto. Evidencia de pentest y retest;
pruebas de aislamiento, XSS y CSRF.

## SEC-02 · P0 \| Aislamiento de demos

**Alcance.** MVP solo imágenes y vídeo saneados; si demo ejecutable
futura, origen separado, iframe sandbox, sin credenciales, red bloqueada
por defecto.

**Funcionamiento y reglas.** MVP usa capturas/video sanitizados, sin
demo activa de terceros. Si P1 incorpora demo, origen dedicado sin
cookies, iframe sandbox restrictivo, CSP sin red, sin navegación
superior y datos sintéticos.

**Aceptación base.** Código de vendedor nunca ejecuta en origen de
marketplace ni lee cookies/local storage; prueba de fuga rechazada.

**Pruebas adicionales y evidencia.** Intentar acceso a cookies,
almacenamiento y red desde contenido de prueba; no ejecución en origen
principal. MVP no carga HTML vendedor en ficha.

## SEC-03 · P0 \| Secretos y datos

**Alcance.** Secret manager, rotación, cifrado en tránsito/reposo,
separación de entornos, datos de producción no usados en test;
minimización de logs.

**Funcionamiento y reglas.** Secretos en gestor por entorno y roles
mínimos; prohibir service key en bundle cliente. Sanitizar logs y
fixtures, cifrar tránsito/reposo según proveedor; rotar y revisar
accesos.

**Aceptación base.** Escaneo de repositorio sin secretos activos;
rotación probada; logs sin tarjetas, tokens, ZIP ni identificaciones
completas.

**Pruebas adicionales y evidencia.** Escanear código y build, simular
rotación y revocación, comprobar logs sin tokens/PII. Test de
credenciales de staging rechazadas en producción.

ÁREA 14 / REQUISITOS 4–6 DE 6

# Seguridad, privacidad y prevención de fraude

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## SEC-04 · P0 \| Fraude

**Alcance.** Controles del PSP, límites de intentos, alertas por
velocidad y patrones anómalos; revisión de vendedor, autopurchases y
reseñas manipuladas.

**Funcionamiento y reglas.** Usar controles PSP, señales de velocidad,
duplicados, chargebacks, discrepancias de identidad y patrones de carga.
Revisar manualmente decisiones de riesgo y limitar datos sensibles.

**Aceptación base.** Simulación de fraude activa revisión o bloqueo; no
se bloquea automáticamente por atributo sensible; existe revisión
humana.

**Pruebas adicionales y evidencia.** Escenario de compra repetida y
cuenta recién restringida crea alerta; caso legítimo tiene revisión y
desbloqueo auditado. No decisiones por atributo sensible.

## SEC-05 · P0 \| Privacidad

**Alcance.** Inventario de datos, bases jurídicas, retención por
categoría, DPA, transferencias, consentimiento de cookies no esenciales,
derechos RGPD.

**Funcionamiento y reglas.** Inventario de tratamientos, base jurídica,
DPAs, transferencias, retención y derechos; consentimiento granular para
analytics/marketing si aplica. Minimizar datos de comprador y no
importar Claude.

**Aceptación base.** Cookies no esenciales no cargan antes de
consentimiento; exportación/borrado probado; retención fiscal/legal
separada; solicitudes se atienden en plazo.

**Pruebas adicionales y evidencia.** Rechazar cookies opcionales impide
scripts; revocar consentimiento funciona; exportación/borrado y
excepción fiscal probadas. Registrar plazo y respuesta.

## SEC-06 · P0 \| Incidentes

**Alcance.** Runbook con severidad, responsables, aislamiento,
revocación de claves, investigación y comunicaciones; evaluación de
notificación RGPD (72 h cuando aplique).

**Funcionamiento y reglas.** Runbook detectar, clasificar, contener,
preservar, investigar, comunicar y recuperar. Responsable seguridad
decide notificación RGPD (72 h cuando aplique) y afectados; retirar
paquete vulnerable y suspender checkout si necesario.

**Aceptación base.** Simulacro de fuga y artefacto malicioso demuestra
aislamiento, registro, escalado y recuperación; informe firmado. \[7\]

**Pruebas adicionales y evidencia.** Tabletop fuga y malware con reloj,
responsables y evidencias; comprobar revocación/rotación, notificación y
retest. Documentar decisión legal de notificar o no.

ÁREA 15 / REQUISITOS 1–3 DE 6

# Legal, fiscal, marca y accesibilidad

Hipótesis: entidad operadora española y lanzamiento inicialmente
español. No es asesoramiento jurídico; validar reglas exactas y
calendario con profesionales antes de producción. \[3–10\]

## LEG-01 · P0 \| Entidad y contratos

**Alcance.** Constitución/alta, cuenta bancaria, aviso legal LSSI, T&C
comprador, acuerdo vendedor, privacidad/cookies, licencias
personal/comercial, política de productos y soporte.

**Funcionamiento y reglas.** Preparar aviso legal, T&C
comprador/vendedor, privacidad, cookies, licencias, política de
moderación y garantías. Identificar quién contrata, emite factura,
presta soporte y responde por reembolso.

**Aceptación base.** Asesoría confirma identidad contractual/fiscal,
titular de marca, responsabilidades, política de garantías y versión de
documentos; enlaces visibles y aceptación trazable.

**Pruebas adicionales y evidencia.** Legal aprueba versiones ES/EN,
navegación accesible y snapshot de aceptación. Texto no presenta
marketplace como oficial ni traslada derechos irrenunciables.

## LEG-02 · P0 \| Consumidores

**Alcance.** Información precontractual, precio final, funcionalidad,
compatibilidad, derechos y proveedor; consentimiento expreso separado
para suministro inmediato y conocimiento pérdida desistimiento si
procede; confirmación duradera.

**Funcionamiento y reglas.** Diseñar consentimiento separado de
suministro inmediato y reconocimiento de pérdida de desistimiento cuando
legalmente proceda; confirmar en soporte duradero. Mantener remedios de
conformidad y función de desistimiento online según norma vigente.

**Aceptación base.** Sin consentimiento válido no se aplica excepción
automáticamente; mantener remedios de conformidad y preparar función
online de desistimiento. Legal verifica fecha de vigencia y
aplicabilidad.

**Pruebas adicionales y evidencia.** Casos sin checkbox, consumidor con
derecho y falta de conformidad reciben ruta válida. Revisión expresa de
RDL 44/2026 y fecha aplicable antes de producción.

## LEG-03 · P0 \| DSA y vendedores

**Alcance.** Evaluar tamaño, obligaciones aplicables/exenciones;
trazabilidad comercial, canal de notificación, decisiones motivadas y
recurso, transparencia de ranking y publicidad.

**Funcionamiento y reglas.** Evaluar DSA por tamaño/rol y obligaciones
aplicables: trazabilidad de comerciantes, aviso y acción, motivación,
recurso, transparencia y ranking. Revisar también P2B y términos de
vendedor cuando proceda.

**Aceptación base.** Matriz legal firmada; identificación comercial y
controles activos cuando corresponda; registro de avisos y decisiones,
sin divulgar documentos KYC.

**Pruebas adicionales y evidencia.** Dictamen de aplicabilidad firmado;
prueba de identidad comercial y denuncia; documentos privados no se
muestran. No activar vendedores sin requisitos legales.

ÁREA 15 / REQUISITOS 4–6 DE 6

# Legal, fiscal, marca y accesibilidad

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## LEG-04 · P0 \| Propiedad intelectual

**Alcance.** Licencia no exclusiva, uso permitido, modificación,
prohibición de reventa del paquete salvo permiso; derechos del autor y
terceros, retirada, atribución.

**Funcionamiento y reglas.** Licencia personal/comercial define usuario,
modificación, uso interno/cliente, redistribución, actualizaciones y
terminación; no concede derechos de terceros ni exclusividad de salida
IA. Revisar IP/branding por versión.

**Aceptación base.** Se archiva declaración y licencia de cada versión;
texto no promete exclusividad de output IA; reclamaciones IP siguen
proceso auditable.

**Pruebas adicionales y evidencia.** Comprador consulta licencia antes
de pagar y descarga copia vigente al comprar. Reclamación IP con prueba
y decisión; versión infractora bloqueada.

## LEG-05 · P0 \| Fiscalidad/reporting

**Alcance.** Validar IVA y OSS, facturación nacional, obligaciones de
registro y DAC7 según actividad real (no asumir que toda descarga está
incluida); póliza/contabilidad si procede.

**Funcionamiento y reglas.** Preparar matriz fiscal por territorio,
sujeto pasivo, tipo de cliente, factura, rectificativa, evidencia de
localización, OSS y obligaciones españolas. DAC7: evaluar si actividad
real encaja; no asumir aplicación automática.

**Aceptación base.** Dictamen escrito, pruebas de facturación y
conciliación aprobadas; no se habilita país sin tratamiento fiscal
confirmado. \[5,6,9\]

**Pruebas adicionales y evidencia.** Asesor aprueba ejemplos reales,
calendario y conservación; no país/territorio sin configuración.
Conciliación con contabilidad y pruebas de numeración.

## LEG-06 · P0 \| Accesibilidad y marketing

**Alcance.** Evaluar Ley 11/2023 y posible exención microempresa;
objetivo voluntario WCAG 2.2 AA; comunicaciones comerciales con opt-in y
baja; no afirmar afiliación oficial.

**Funcionamiento y reglas.** Revisar accesibilidad de comercio
electrónico, posibles excepciones y obligaciones; aplicar WCAG 2.2 AA
como objetivo. Revisar LSSI, cookies, marketing y baja; evaluar marca
nominativa y nombre propio.

**Aceptación base.** Auditoría accesibilidad de flujos clave y revisión
de marca aprobadas; baja comercial funciona; textos legales y datos de
contacto accesibles. \[3,10\]

**Pruebas adicionales y evidencia.** Auditoría de flujos, política de
consentimiento y baja probadas; textos de contacto accesibles. Informe
legal documenta alcance y fecha de revisión.

ÁREA 16 / REQUISITOS 1–3 DE 6

# Calidad no funcional, SEO y analítica

Metas propuestas para MVP, no compromisos contractuales. Medir con
pruebas reproducibles y observación en producción. La interfaz debe
funcionar en móvil, tablet y escritorio.

## NFR-01 · P0 \| Responsive y accesibilidad

**Alcance.** Anchos 360, 768 y 1440 px; teclado, focus, contraste AA,
labels, mensajes de error, lector de pantalla y zoom 200%.

**Funcionamiento y reglas.** Design system con tokens, contraste, foco,
inputs etiquetados, mensajes asociados, navegación por teclado y lector.
Responsive 360/768/1440 px, zoom 200%, idioma y formato local.

**Aceptación base.** Flujos registro, catálogo, compra, descarga y venta
sin bloqueo por teclado/lector; sin scroll horizontal injustificado ni
errores críticos axe.

**Pruebas adicionales y evidencia.** Axe sin errores críticos, recorrido
manual teclado/lector en registro, compra, biblioteca y alta vendedor;
sin contenido cortado ni scroll horizontal injustificado.

## NFR-02 · P0 \| Rendimiento

**Alcance.** Meta p75 LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1 en páginas
públicas; API catálogo p95 ≤500 ms en carga de prueba (50 concurrentes).

**Funcionamiento y reglas.** Objetivos propuestos p95 API lectura \<500
ms en carga definida, checkout interno \<1 s excluyendo PSP; Core Web
Vitals p75 LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1. Lazy media y paginación.

**Aceptación base.** Informe de carga y Lighthouse/medición real
documentan entorno; paginación y optimización de imágenes; errores \<1%
en prueba objetivo.

**Pruebas adicionales y evidencia.** Prueba 50 usuarios concurrentes 15
min, error \<1%, documentar región/fixtures; medir p75 real cuando haya
datos suficientes. Incumplimiento crítico bloquea.

## NFR-03 · P0 \| SEO/GEO

**Alcance.** URLs estables, SSR, metadata, canonical, sitemap, robots,
hreflang ES/EN, Product/Offer y Breadcrumb estructurados con datos
reales; noindex privado.

**Funcionamiento y reglas.** SSR/SSG para páginas públicas, URLs
canónicas, hreflang ES/EN, sitemap, robots, Product/Offer cuando exacto,
OpenGraph, contenido útil y guías citables. No indexar
cuenta/checkout/admin.

**Aceptación base.** Sitemap solo páginas públicas; datos estructurados
validan y reflejan precio real; no se indexan biblioteca, checkout,
admin ni URLs firmadas.

**Pruebas adicionales y evidencia.** Crawler confirma solo URLs públicas
y 404/410 adecuados; structured data coincide con precio/stock real. No
prometer ranking ni citación de IA.

ÁREA 16 / REQUISITOS 4–6 DE 6

# Calidad no funcional, SEO y analítica

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## NFR-04 · P0 \| Observabilidad

**Alcance.** Métricas de disponibilidad, errores, latencia, checkout,
cola, descargas y conciliación; alertas accionables y logs con ID de
correlación.

**Funcionamiento y reglas.** Logs estructurados con requestId, métricas
latency/error, traces y alertas para webhook backlog, conciliación,
descarga, cola y recursos; monitor sintético sin dinero real.

**Aceptación base.** Fallo sintético de compra/descarga dispara alerta;
operador llega a pedido/evento sin datos sensibles; panel de salud
accesible a operaciones.

**Pruebas adicionales y evidencia.** Inyectar fallo y comprobar
alerta/ruta a runbook; sin PII, tokens o ZIP. Definir propietario y
tiempo de respuesta según cobertura.

## NFR-05 · P0 \| Analítica de negocio

**Alcance.** Eventos view_product, search, checkout_started, purchase,
download, install_reported, seller_verified, version_published, refund;
deduplicar purchase por pedido.

**Funcionamiento y reglas.** Eventos consentidos de view_product,
search, checkout_start, purchase_confirmed, download_issued,
installation_reported; métricas financieras desde ledger. Deduplicar por
eventId y separar entornos.

**Aceptación base.** Eventos respetan consentimiento aplicable, no
contienen PII ni prompts; GMV e ingresos provienen de ledger, no de
píxeles.

**Pruebas adicionales y evidencia.** Rechazo de consentimiento bloquea
tracking opcional; webhook duplicado no duplica venta; dashboard
concilia con ledger y define denominadores.

## NFR-06 · P0 \| Disponibilidad y recuperación

**Alcance.** Objetivos internos 99,5% mensual, RPO ≤24 h y RTO ≤4 h;
copias cifradas, restore probado, plan para caídas de terceros.

**Funcionamiento y reglas.** Objetivo propuesto 99,5% disponibilidad
mensual, RPO ≤24 h y RTO ≤4 h; copias DB y objetos independientes,
cifradas, reconciliación PSP tras restore; evaluar PITR para pagos.

**Aceptación base.** Restauración en entorno aislado verifica DB,
paquetes, hashes y reconciliación; simulacro mide RPO/RTO y deja
evidencia.

**Pruebas adicionales y evidencia.** Restaurar entorno aislado,
comprobar hash, pedidos, licencias y eventos desde PSP. Medir
pérdida/tiempo real; si supera objetivo, corregir antes de GO.

ÁREA 17 / REQUISITOS 1–3 DE 6

# Entornos, despliegue y operación

Entornos dev/staging/prod con cuentas, buckets, claves y bases
independientes. Toda publicación pasa por pipeline y aprobación; nunca
se despliega desde cambios locales no revisados.

## OPS-01 · P0 \| Repositorio y CI/CD

**Alcance.** Monorepo o estructura clara, branch protection, PR,
lint/typecheck/unit/integration/E2E, análisis dependencias y secretos;
migraciones controladas.

**Funcionamiento y reglas.** Monorepo con apps/web, worker,
packages/domain, db/migrations, tests, infra y docs; ramas protegidas,
PR review, CI lint/typecheck/unit/integration/E2E/security; pin
dependencias.

**Aceptación base.** PR con test fallido no se fusiona; build
reproducible y artefacto versionado; despliegue staging automático y
producción aprobado.

**Pruebas adicionales y evidencia.** PR con fallo bloqueado, staging
automático, prod con aprobación y artefacto SHA. Repetir build y
rollback; secretos no aparecen en CI.

## OPS-02 · P0 \| Infraestructura y DNS

**Alcance.** Dominio, DNS, certificados, CDN, región y presupuestos;
SPF/DKIM/DMARC para correo; variables por entorno documentadas.

**Funcionamiento y reglas.** Dominios, TLS, redirects, DNS,
SPF/DKIM/DMARC, remitente, R2 CORS, callbacks Auth/PSP y configuración
por entorno. Contratos y región aprobados; cuentas a nombre de empresa.

**Aceptación base.** HTTPS y dominio canónico funcionan; correo
transaccional pasa autenticación; ningún secreto de staging se usa en
prod.

**Pruebas adicionales y evidencia.** Prueba TLS, email entregado,
webhook firmado y aislamiento de claves. Inventario de DNS, accesos,
renovación y recuperación del dominio.

## OPS-03 · P0 \| Release y rollback

**Alcance.** Migraciones compatibles hacia atrás, feature flags, canary
interno, rollback app y estrategia forward-fix de DB; mantenimiento
informado.

**Funcionamiento y reglas.** Release con migraciones expand/contract,
compatibilidad hacia atrás, feature flags, smoke y observación. Rollback
aplicación no elimina asientos ni pedidos; reversión DB requiere plan
específico.

**Aceptación base.** Prueba rollback conserva órdenes pagadas y evita
duplicados; activación checkout se puede deshabilitar sin romper
biblioteca.

**Pruebas adicionales y evidencia.** Simular release fallido con pago
durante transición; reconciliar y recuperar. Kill switch detiene venta
sin cerrar biblioteca ni webhooks.

ÁREA 17 / REQUISITOS 4–6 DE 6

# Entornos, despliegue y operación

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## OPS-04 · P0 \| Pruebas de integración

**Alcance.** Stripe test/live separados, webhook verificado, pagos de
prueba controlados, R2 firmado, email entrega y conciliación; revisar
límites y costes.

**Funcionamiento y reglas.** Separar sandbox y producción. Checklist
smoke: alta controlada, catálogo, compra autorizada de bajo importe,
webhook, documento, licencia, descarga y devolución aprobada.

**Aceptación base.** Smoke test en producción controlado con compra real
autorizada y devolución; evidencia en ledger, recibo y descarga; sin
test data visible.

**Pruebas adicionales y evidencia.** Guardar IDs y conciliación de
compra real controlada, sin reseña artificial ni test data pública. No
ejecutar hasta autorización finanzas/legal.

## OPS-05 · P0 \| Runbooks

**Alcance.** Procedimientos de pago atascado, reembolso, fraude, pérdida
webhook, vendedor suspendido, paquete vulnerable, caída Claude y
restore.

**Funcionamiento y reglas.** Runbooks para pago incierto, webhook
perdido, payout fallido, ZIP malicioso, outage Claude, fuga, restore y
retirada. Cada uno tiene señal, responsable, acciones seguras,
validación y comunicación.

**Aceptación base.** Operador distinto del desarrollador ejecuta casos
simulados usando guía; escalado y contactos actualizados.

**Pruebas adicionales y evidencia.** Operador no autor del código
ejecuta simulacro; resultados y tiempos registrados. No editar DB
directamente para corregir dinero.

## OPS-06 · P0 \| Continuidad y costes

**Alcance.** Presupuesto mensual por servicio, alertas de gasto y
cuotas, titularidad de dominios/cuentas, rotación y revocación accesos,
plan de cierre.

**Funcionamiento y reglas.** Inventario proveedores y costes, alertas
por consumo, límites de carga/cola, backups y propietario de cuentas.
Plan de cierre: detener ventas, liquidar, preservar acceso/remedios y
comunicar plazos.

**Aceptación base.** Alertas de presupuesto funcionan; propietario
conserva acceso y backups; política de cierre informa compradores y
protege obligaciones pendientes.

**Pruebas adicionales y evidencia.** Simular exceso de presupuesto y
pérdida de proveedor; alertas funcionan y se puede exportar
datos/objetos. Plan de continuidad aprobado.

ÁREA 18 / REQUISITOS 1–3 DE 6

# QA, UAT y trazabilidad de requisitos

Cada requisito tiene ID, prioridad y criterio verificable. P0 bloquea
lanzamiento; P1 puede diferirse con aprobación. Ninguna prueba de este
documento ha sido ejecutada todavía.

## TST-01 · P0 \| Estrategia de pruebas

**Alcance.** Unitarias (precios, estados, permisos), integración (DB,
Stripe, R2), contrato API, E2E Playwright, seguridad, accesibilidad,
carga, recuperación y UAT.

**Funcionamiento y reglas.** Matriz
requisito→caso→fixture→entorno→resultado→evidencia→responsable.
Unitarias de dinero/estado, integración RLS/PSP/storage, E2E, seguridad,
a11y, carga, restore y compatibilidad real.

**Aceptación base.** Todos los P0 tienen ≥1 caso de prueba vinculado,
resultado esperado, responsable y evidencia; cobertura crítica incluye
negativos.

**Pruebas adicionales y evidencia.** Cada P0 tiene nominal y negativo
pertinente; 100% ejecutado y aprobado antes de GO. Evidencia incluye
commit, fecha, entorno y resultado; no inventar pass.

## TST-02 · P0 \| E2E comprador

**Alcance.** Alta → búsqueda → ficha → checkout → pago → biblioteca →
descarga → reconstrucción Claude → soporte/reseña → devolución cuando
proceda.

**Funcionamiento y reglas.** Caso comprador: registro verificado,
búsqueda, ficha, consentimiento, pago, callback, webhook, biblioteca,
hash, reconstrucción y ticket/reseña; incluir devolución y caso gratis.

**Aceptación base.** Caso nominal pasa en staging y smoke controlado
prod; se verifica email, ledger, versión y permiso. Fallo de instalación
abre ticket.

**Pruebas adicionales y evidencia.** Validar pedido, PSP, ledger,
derecho, email y fixture en Claude. Probar acceso cruzado y caída email;
resultado reproducible desde datos limpios.

## TST-03 · P0 \| E2E vendedor

**Alcance.** Alta → KYC → borrador → ZIP → revisión → publicación →
venta → actualización → payout/reembolso.

**Funcionamiento y reglas.** Caso vendedor: alta, KYC, borrador, carga,
análisis, rechazo/corrección, revisión, publicación, compra, v2, payout
y refund. Dos cuentas independientes.

**Aceptación base.** Caso nominal y rechazo de ZIP/KYC pasan; vendedor
ve neto correcto; comprador anterior conserva versión adquirida.

**Pruebas adicionales y evidencia.** Comparar importes y versión
anterior; KYC no apto y ZIP inseguro bloquean publicación. Evidencia de
cada transición y actor.

ÁREA 18 / REQUISITOS 4–6 DE 6

# QA, UAT y trazabilidad de requisitos

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## TST-04 · P0 \| E2E excepciones

**Alcance.** Webhook duplicado/desordenado/perdido; pago rechazado; URL
caducada; acceso cruzado; zip bomb; retiro; disputa; caída correo;
restauración.

**Funcionamiento y reglas.** Matriz de fallos: duplicación/desorden de
eventos, red, 3DS, expiración, acceso ajeno, ZIP malicioso, refund
parcial, disputa, restore y retirada crítica.

**Aceptación base.** Sin pérdida de fondos, acceso indebido, duplicados
ni producto no aprobado público. Todos los casos registrados con
evidencia.

**Pruebas adicionales y evidencia.** Inyectar fallos deterministas y
comprobar invariantes de dinero, derechos y publicación. Cero
pérdida/duplicado; incidencias recuperables por runbook.

## TST-05 · P0 \| UAT

**Alcance.** Piloto propuesto: 10 creadores, ≥30 productos aprobados y
20 compradores; medir instalación, descubrimiento y soporte; probar
flujo con cuentas independientes.

**Funcionamiento y reglas.** Piloto 10 creadores, 30 productos, 20
compradores propuestos; casos representativos y encuesta de instalación.
Registrar errores y tiempos, severidad y re-test; no contar asistencia
como autónoma.

**Aceptación base.** 100% P0 superado, cero defectos Sev1/Sev2 abiertos,
instalación piloto ≥90% sin asistencia, responsables firman UAT y
revisión legal.

**Pruebas adicionales y evidencia.** 100% P0 superado, cero Sev1/2, ≥90%
instalaciones autónomas según muestra; firma PO/QA/legal/finanzas. Si no
se alcanza, repetir piloto tras corrección.

## TST-06 · P0 \| Definición de terminado

**Alcance.** Código revisado, criterios aceptados, tests, seguridad,
accesibilidad, migraciones, telemetría, documentación, rollback, soporte
y aprobación PO.

**Funcionamiento y reglas.** DoD por historia: criterio, test
nominal/negativo, review, seguridad, accesibilidad, migración, logs,
docs, rollback y evidencia en issue. Definition of Ready incluye
dependencias y mockup cuando aplique.

**Aceptación base.** No se marca Done con demo visual solamente;
evidencia y PR referenciados al ID; defectos menores aceptados
explícitamente con fecha y responsable.

**Pruebas adicionales y evidencia.** Una demo sin test no pasa a Done;
P0 sin evidencia bloquea gate. Excepciones P1 registradas con
responsable y fecha, no exención legal/seguridad.

ÁREA 19 / REQUISITOS 1–3 DE 6

# Go-to-market, indicadores y lanzamiento

Lanzar de forma controlada y reversible, no únicamente publicar una
landing. Objetivos piloto propuestos sujetos a disponibilidad de
creadores y presupuesto.

## GTM-01 · P0 \| Marca y comunicación

**Alcance.** Nombre propio, dominio, identidad visual, guía de estilo,
mensaje de independencia de Anthropic, páginas ES/EN y contenido
educativo.

**Funcionamiento y reglas.** Seleccionar marca propia y dominio; guía
visual, tono, propuesta de valor y disclaimers. Home ES/EN, página
creador, tutorial y mensajes de soporte coherentes.

**Aceptación base.** Revisión de disponibilidad legal/dominio y marca
completada; textos sin promesas falsas de ingresos o compatibilidad
universal.

**Pruebas adicionales y evidencia.** Búsqueda de marca y derechos
aprobada; auditoría de textos evita afiliación o ingresos garantizados.
Validar navegación e idioma.

## GTM-02 · P0 \| Oferta inicial

**Alcance.** Captar 10 creadores y preparar ≥30 productos revisados,
distribuidos en ≥4 categorías; combinar gratis y pago.

**Funcionamiento y reglas.** Captación de autores profesionales;
plantilla, sesión de onboarding, calendario editorial y revisión.
Objetivo 30 productos en ≥4 categorías, con gratuitos y pago, sin
duplicados de baja calidad.

**Aceptación base.** Catálogo no vacío, todos con pruebas y licencia; no
se usan reseñas ficticias; cada autor acepta contrato y está habilitado.

**Pruebas adicionales y evidencia.** Cada producto publicado tiene
licencia, pruebas y vendedor habilitado; muestra de catálogo revisada
por PO. Si oferta insuficiente, retrasar apertura.

## GTM-03 · P0 \| Adquisición

**Alcance.** Landing para creadores, waitlist consentida, tutorial de
instalación, contenido SEO, comunidades relevantes y outreach permitido.

**Funcionamiento y reglas.** Waitlist voluntaria, contenidos
comparativos y tutoriales, outreach permitido en comunidades, campañas
con UTM y presupuesto. Medir coste de adquisición por canal sin spam.

**Aceptación base.** Canales y presupuesto aprobados; captación no
requiere spam; medición por UTM y consentimientos; emails incluyen baja.

**Pruebas adicionales y evidencia.** Consentimiento y baja verificados;
atribución y presupuesto registrados. No comprar reseñas ni enviar
mensajes masivos sin base válida.

ÁREA 19 / REQUISITOS 4–6 DE 6

# Go-to-market, indicadores y lanzamiento

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## GTM-04 · P0 \| KPIs

**Alcance.** GMV neto de devoluciones, ingreso comisión, margen
contribución, conversión checkout, productos activos, creadores activos,
instalación declarada, refund rate y soporte.

**Funcionamiento y reglas.** Definir GMV base neta de reembolsos,
comisión neta, margen tras fees/soporte, funnel, CAC, repetición,
instalación declarada, refund y chargeback. Cohortes por fecha y moneda.

**Aceptación base.** Definiciones en dashboard y reconciliación mensual;
tasa instalación = éxitos declarados/intentos con respuesta, mostrando
denominador y sesgo.

**Pruebas adicionales y evidencia.** Dashboard reconcilia con ledger;
denominadores y ventanas visibles, muestra pequeña marcada. No confundir
GMV con facturación ni clic con instalación.

## GTM-05 · P0 \| Lanzamiento gradual

**Alcance.** Piloto privado, beta limitada, apertura pública por feature
flag; monitorizar conversiones, fallos, tickets y conciliación diaria.

**Funcionamiento y reglas.** Piloto privado con allowlist, beta limitada
por país/producto, apertura con flag. Revisar diariamente pagos,
tickets, instalación, fraude, alertas y coste; parar ventas ante
trigger.

**Aceptación base.** Responsable puede detener nuevas ventas ante
incidente crítico sin perder compras válidas; comunicación y reversión
ensayadas.

**Pruebas adicionales y evidencia.** Ensayar kill switch, comunicación y
recuperación; comprador existente mantiene acceso seguro. GO firmado y
métricas revisadas durante ventana inicial.

## GTM-06 · P1 \| Crecimiento

**Alcance.** Referral, merchandising, colecciones editoriales, nuevos
países, herramientas de autor, traducción y nuevas plataformas.

**Funcionamiento y reglas.** Backlog de crecimiento por hipótesis,
esfuerzo, riesgo y KPI; ampliar países, bundles, afiliación, otras IA y
herramientas de autor solo tras evidencias y revisión de términos.

**Aceptación base.** Se prioriza por datos de adquisición/retención y
margen; cada extensión tiene evaluación legal y técnica previa.

**Pruebas adicionales y evidencia.** Feature P1 sin aprobación permanece
apagada. Cada experimento tiene métrica, umbral y reversión; no
crecimiento a costa de cumplimiento.

ÁREA 20 / REQUISITOS 1–3 DE 6

# Roadmap, decisiones y gates de salida

Secuencia propuesta; sin duración cerrada hasta conocer equipo,
presupuesto y resultado de portabilidad. Asignar responsables nominales
en kickoff. No confundir documento con marketplace implementado.

## GATE-01 · P0 \| Fase 0: validación

**Alcance.** PO + técnico + legal: PoC de 10 artefactos, entrevistas con
creadores/compradores, dictamen marca/términos y modelo fiscal/pagos.

**Funcionamiento y reglas.** Entregables: matriz PoC, evidencia de
demanda, decisión legal/fiscal, nombre, alcance y ADR de pagos. Asignar
dueño, fecha y criterio a cada decisión.

**Aceptación base.** Salida: POR aprobado, modelo contractual y país
aprobados, evidencia de interés de vendedores/compradores; si falla,
pivotar o detener.

**Pruebas adicionales y evidencia.** Acta de gate incluye
hash/evidencia, 10 muestras y fallos, validación de mercado. Si falla
portabilidad o derechos, no construir comercio como si resuelto.

## GATE-02 · P0 \| Fase 1: fundamentos

**Alcance.** Tech lead: diseño UX, arquitectura, esquema, auth/RLS,
entornos CI/CD, catálogo y publicación de prueba.

**Funcionamiento y reglas.** Entregables: wireframes, design system,
arquitectura, modelo DB, auth/RLS, entornos, catálogo y carga/revisión.
Implementar permisos antes de datos reales.

**Aceptación base.** Salida: permisos probados, producto aprobado
visible, borrador aislado, pipeline y staging operativos.

**Pruebas adicionales y evidencia.** Demo funcional con pruebas, roles y
estados; producto aprobado visible y borrador privado. PO y tech lead
firman con defectos pendientes clasificados.

## GATE-03 · P0 \| Fase 2: comercio

**Alcance.** Backend/finanzas: checkout, Connect, ledger, biblioteca,
descargas, versiones, documentos, reembolsos y conciliación.

**Funcionamiento y reglas.** Entregables: integración PSP sandbox,
cotización, order, webhook, ledger, licencia, R2, factura, refund y
conciliación. Prueba real Claude ya aprobada.

**Aceptación base.** Salida: compra E2E y devolución sandbox sin
diferencias; descarga protegida y reconstrucción validada.

**Pruebas adicionales y evidencia.** E2E compra y devolución cuadran en
céntimos; replay idempotente, prueba de acceso cruzado y descarga
válida; finanzas firma.

ÁREA 20 / REQUISITOS 4–6 DE 6

# Roadmap, decisiones y gates de salida

Continuación de los requisitos de esta área. Los criterios de aceptación
incluyen el resultado funcional y las evidencias mínimas de
verificación.

## GATE-04 · P0 \| Fase 3: confianza

**Alcance.** Moderación, soporte, legal, seguridad, accesibilidad, SEO,
analítica, backoffice y runbooks.

**Funcionamiento y reglas.** Entregables: moderación, soporte, admin,
seguridad, privacidad, accesibilidad, SEO, analytics, runbooks y
restauración. Legal y seguridad revisan antes de piloto.

**Aceptación base.** Salida: revisión independiente sin críticos/altos
abiertos, textos aprobados, restore y atención probados.

**Pruebas adicionales y evidencia.** Sin críticos/altos de seguridad,
textos aprobados, restore medido y operadores formados. Evidencia de
revisión independiente y remedios.

## GATE-05 · P0 \| Fase 4: piloto y producción

**Alcance.** PO, QA, operaciones y finanzas: UAT, catálogo inicial,
smoke real controlado, alertas, conciliación, plan rollback y aprobación
final.

**Funcionamiento y reglas.** Entregables: UAT, catálogo, release, smoke
autorizado, conciliación, monitor, soporte, rollback y acta. Activar
venta por etapas con responsable de decisión.

**Aceptación base.** GO solo si todos P0 aprobados con evidencia, cero
Sev1/Sev2, conciliación sin diferencias sin explicar, responsables de
soporte asignados y gates firmados.

**Pruebas adicionales y evidencia.** GO solo si 100% P0 pass, cero
Sev1/2, diferencias sin explicar cero, derechos y fiscalidad aprobados.
Prueba kill switch y acta con versión desplegada.

## GATE-06 · P0 \| Decisión No-Go

**Alcance.** Bloqueantes: portabilidad no probada, modelo
fiscal/contractual incierto, pagos no conciliados, seguridad crítica,
falta de derechos o soporte incapaz.

**Funcionamiento y reglas.** Registrar motivo, impacto, responsable,
plan de corrección, evidencia de reentrada y fecha de nueva revisión.
Mantener checkout apagado y comunicar sin prometer fecha.

**Aceptación base.** No se activan ventas; se documenta causa, dueño y
criterio de reentrada. Se permite landing informativa sin cobro solo si
legalmente aprobada.

**Pruebas adicionales y evidencia.** Simular fallo crítico tras GO:
pausar ventas, preservar webhooks/biblioteca segura, activar runbook. No
reabrir sin re-test y nueva aprobación.

ANEXO A1 / UX Y NAVEGACIÓN

# Mapa de pantallas públicas y comprador

Cada pantalla incluye loading, empty, error recuperable, éxito,
navegación por teclado y traducción ES/EN. Las rutas son propuestas; su
contrato se congela con los wireframes. El precio y los permisos siempre
provienen del servidor.

| **Ruta / pantalla**    | **Componentes y comportamiento**                                                                                | **Validación clave**               |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| /                      | Hero, buscador, categorías, destacados, cómo funciona, CTA creator, FAQ, footer legal.                          | CAT-01; navegación móvil.          |
| /explore               | Filtros persistidos en URL, tarjetas, orden, paginación, contador.                                              | CAT-02/03; sin productos privados. |
| /products/\[slug\]     | Galería, título, vendedor, compatibilidad, precio/licencia, descripción, changelog, reseñas, compra y denuncia. | CAT-04; campos obligatorios.       |
| /creators/\[slug\]     | Bio pública, identidad comercial exigible, catálogo, reseñas.                                                   | CAT-05; no PII/KYC.                |
| /auth/\*               | Registro, verificación, login, reset, recuperación y errores.                                                   | IAM-01/05; anti enumeración.       |
| /checkout/\[quote\]    | Snapshot de compra, identidad, impuestos, textos, consentimientos y botón pago; redirect PSP.                   | ORD-01/02; precio servidor.        |
| /checkout/status       | Pendiente, pagado o fallido; consulta backend, biblioteca si confirmado.                                        | ORD-03/04; no acceso por redirect. |
| /account/library       | Compras, licencias, versiones, descarga, guía y soporte.                                                        | LIB-01/02/04; ownership.           |
| /account/orders/\[id\] | Detalle, factura/recibo, reembolso, desistimiento según derecho.                                                | ORD-05/SUP-04; dueño.              |
| /account/settings      | Perfil, seguridad, preferencias, privacidad y cierre.                                                           | IAM-02/SEC-05.                     |
| /help, /legal/\*       | FAQ, tutorial, estado, tickets, textos versionados, contacto y cookies.                                         | SUP-02/LEG-01/02.                  |

## Componentes reutilizables

Header y navegación; ProductCard; ProductGallery; CompatibilityBadge
(solo probado); PriceBreakdown; LicensePicker; ConsentForm;
StatusBanner; EmptyState; ErrorState; Pagination; DownloadButton;
InstallGuide; TicketForm. Todos tienen estados deshabilitado, error,
foco y carga; ningún botón de acción queda sin implementación.

ANEXO A2 / UX Y NAVEGACIÓN

# Portal del vendedor y backoffice

| **Ruta / pantalla**              | **Componentes y acciones**                                                        | **Control**                    |
| -------------------------------- | --------------------------------------------------------------------------------- | ------------------------------ |
| /sell                            | Propuesta, costes, elegibilidad, FAQ, alta.                                       | No prometer ingresos.          |
| /seller/onboarding               | Datos negocio, acuerdos, estado KYC, redirect PSP.                                | VEN-01; webhooks verificados.  |
| /seller/dashboard                | KPIs, ventas, saldo, tareas, incidencias.                                         | VEN-02; ledger.                |
| /seller/products                 | Tabla, estado, filtros, editar, crear, retirar.                                   | VEN-04; propiedad.             |
| /seller/products/new             | Wizard de info, galería, licencia/precio, compatibilidad, carga, pruebas, submit. | VEN-03/MOD-01; borrador.       |
| /seller/products/\[id\]/versions | Historial, hashes, nueva versión, cambios y revisiones.                           | PKG-04; inmutabilidad.         |
| /seller/finance                  | Movimientos, payouts, documentos y CSV.                                           | VEN-05; separación de fondos.  |
| /seller/support                  | Tickets asignados y respuesta.                                                    | VEN-06; mínimo dato.           |
| /admin/reviews                   | Cola, evidencia escaneo y PoC, aprobar/rechazar.                                  | MOD-02/03; sin autoaprobación. |
| /admin/catalog                   | Taxonomía, publicación, retiro y flags.                                           | ADM-03; auditoría.             |
| /admin/users                     | Roles, estado, suspensión, revisión.                                              | ADM-02/IAM-04; MFA.            |
| /admin/finance                   | Pedidos, refunds, disputas, conciliación y payouts.                               | ADM-04; doble control.         |
| /admin/support                   | Tickets, denuncias, prioridad, SLA y escalado.                                    | SUP-03/06; RBAC.               |
| /admin/settings                  | Tarifas, países, tipos, legal, flags, auditoría.                                  | ADM-05/06; versionado.         |

## Validación de formularios

Campos obligatorios, límite de longitud, errores junto al campo y
resumen accesible. Validar cliente para UX y servidor para autoridad.
Borradores autosalvados; deshabilitar doble submit sin confiar solo en
UI. Mutaciones críticas requieren confirmación, motivo y estado de
resultado. No usar HTML de vendedor en interfaz principal.

ANEXO B / RBAC Y SEGURIDAD

# Matriz de acceso

A = actuar, L = leer, O = propio/asignado, — = denegado. Admin técnico
no hereda automáticamente finanzas ni moderación; rol separado y
asignación explícita. Los privilegios no sustituyen las comprobaciones
de ownership.

| **Recurso**           | **Visita** | **Compra** | **Autor** | **Mod.** | **Soporte** | **Finanzas** | **Admin** |
| --------------------- | ---------- | ---------- | --------- | -------- | ----------- | ------------ | --------- |
| Catálogo público      | L          | L          | L         | L        | L           | L            | L         |
| Pedidos y licencias   | —          | O          | O\*       | —        | O\*         | L            | —         |
| ZIP aprobado          | —          | O          | O         | L\*      | —           | —            | —         |
| Borrador / cuarentena | —          | —          | O         | O\*      | —           | —            | —         |
| Aprobar versión       | —          | —          | —         | A        | —           | —            | —         |
| Tickets               | —          | O          | O\*       | —        | A           | O\*          | —         |
| Reembolso             | —          | O\*\*      | —         | —        | O\*\*       | A            | —         |
| Ledger / payout       | —          | —          | O         | —        | —           | A            | —         |
| Usuarios / roles      | —          | O          | O         | —        | O\*         | —            | A         |
| Configuración crítica | —          | —          | —         | —        | —           | O\*          | A         |
| Audit log             | —          | —          | —         | O\*      | O\*         | O\*          | O\*       |

\* Solo campos y objetos necesarios para función asignada. \*\*
Solicitud o preparación, nunca autorización financiera. Moderador accede
a artefacto en entorno de revisión aislado.

## Invariantes de autorización

Todas las mutaciones comprueban actor, rol, recurso, estado y ámbito.
Consultas de catálogo filtran publicable en servidor. Las URLs de
almacenamiento no son ACL. Service role nunca se entrega al navegador;
los accesos internos están auditados. Evitar enumeración mediante 404
cuando revelar existencia sea sensible. MFA obligatorio en
administración.

## Casos de prueba mínimos

A y B compran productos distintos; A intenta usar IDs de B en pedidos,
descargas y tickets; autor intenta aprobar su versión; soporte intenta
cambiar comisión; finanzas intenta concederse admin; comprador anónimo
intenta acceder al ZIP. Todas las operaciones prohibidas se deniegan sin
modificar estado.

ANEXO C1 / ARQUITECTURA

# Componentes y límites de confianza

Arquitectura de monolito modular propuesta; evitar microservicios
prematuros. El worker de análisis sí está separado por seguridad y
duración de tareas. No existe conexión al Claude del comprador.

| **Componente** | **Responsabilidad / tecnología propuesta**                                        | **Límite y fallo**                                    |
| -------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Web pública    | Next.js SSR/SSG y Tailwind; Vercel. Catálogo, ficha, UX y SEO.                    | Sin claves privadas ni ejecución de ZIP.              |
| API de negocio | Next.js server/API modular; auth, precios, pedidos, licencias, permisos.          | Validar entradas y transacciones; no confiar cliente. |
| Identidad y DB | Supabase Auth + PostgreSQL; RLS, constraints, migrations, ledger.                 | Service role solo backend; separación de entornos.    |
| Almacenamiento | Cloudflare R2: cuarentena, privado aprobado, media pública, backup independiente. | PUT/GET firmado, verificación hash, lifecycle.        |
| Worker y cola  | Proceso aislado con recursos limitados, sin red para escaneo; job persistente.    | Reintentos, DLQ, timeout; fallo no aprueba.           |
| Pagos          | Stripe Checkout/Connect, modo pendiente de ADR, webhook inbox.                    | PSP confirma fondos; conciliación independiente.      |
| Correo         | Resend o alternativa; outbox, templates, autenticación DNS.                       | Fallo de email no revierte compra.                    |
| Observabilidad | Logs, métricas, alertas, uptime, trazas; herramienta a elegir.                    | Minimizar PII; alertas con dueño.                     |
| Claude externo | Comprador extrae ZIP, adjunta archivo y ejecuta prompt probado.                   | Sin API, tokens, credenciales ni telemetría privada.  |

## Secuencia crítica

Autor → API upload ticket → R2 cuarentena → cola → worker → revisión
humana → objeto privado aprobado → publicación DB. Comprador → API quote
→ PSP Checkout → webhook verificado → transacción ledger + derecho +
outbox → biblioteca → descarga autorizada → Claude externo. Cualquier
fallo entre pasos queda reanudable; nunca conceder derecho desde un
redirect.

ANEXO C2 / DATOS

# Modelo relacional: catálogo e identidad

Diseño lógico inicial. PK UUID, timestamps UTC, campos monetarios int64
en minor units, versionado optimista en entidades editables. Migraciones
SQL y políticas RLS deben formalizar este modelo.

| **Entidad**          | **Campos mínimos / relaciones**                                               | **Restricción**                                   |
| -------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------- |
| users / profiles     | id, auth_user_id, display_name, locale, status, created_at                    | auth_user_id unique; perfil propio.               |
| roles / memberships  | user_id, role, scope, granted_by, granted_at                                  | unique user/role/scope; no autoasignación.        |
| seller_accounts      | id, user_id, legal_entity_ref, country, psp_account_id, status, capabilities  | PSP ID unique; status verificado.                 |
| products             | id, seller_id, slug, category_id, state, current_version_id                   | slug unique; versión del mismo producto.          |
| product_translations | product_id, locale, title, summary, description, features                     | unique product/locale; sanitización.              |
| categories / tags    | id, slug, locale labels; product_tags                                         | slug unique, taxonomía aprobada.                  |
| versions             | id, product_id, semver, manifest_json, sha256, object_key, status, created_at | unique product/semver; inmutable tras aprobación. |
| assets / uploads     | id, owner_id, version_id, key, bytes, mime, hash, status, expires_at          | owner + objeto; cuarentena privada.               |
| compatibility_tests  | version_id, plan, client, method, checked_at, result, evidence_ref            | solo pass vigente visible.                        |
| reviews_moderation   | version_id, reviewer_id, decision, report_hash, reason, timestamp             | no autor como reviewer; append-only.              |
| licenses / prices    | id, product_id, terms_version, type, currency, amount, effective_at           | snapshot por pedido; importe ≥0.                  |
| consents             | user_id, order_id, purpose, document_version, accepted_at, proof_ref          | no consentimiento implícito.                      |

## Integridad y ciclo de vida

No borrar productos con compras; distinguir despublicación, retirada y
borrado legal controlado. La revisión identifica exactamente el hash de
versión. Las consultas de listado usan índices por status/categoría/país
y versión actual; búsqueda con índice full text. Los objetos públicos
contienen solo medios saneados.

ANEXO C3 / DATOS

# Modelo relacional: comercio y operaciones

| **Entidad**                    | **Campos mínimos / relaciones**                                                      | **Restricción**                                 |
| ------------------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------- |
| quotes                         | id, buyer_id, price_id, version_id, country, total, expires_at, snapshot             | expira; servidor calcula.                       |
| orders / order_items           | id, buyer_id, seller_id, status, currency, quote_id; item version, license, snapshot | una línea MVP; no mutar histórico.              |
| payments                       | order_id, psp_intent_id, attempt, status, amount, currency                           | PSP ID único; no doble paid.                    |
| journal_entries / lines        | id, event_ref, created_at; account, debit, credit, currency, seller_id               | asiento balanceado; no update/delete.           |
| transfers / payouts            | psp_id, seller_id, amount, status, currency, timestamp                               | PSP ID único por cuenta.                        |
| refunds / disputes             | order_id, psp_id, amount, status, reason, actor, deadlines                           | total refund ≤ cobrado; reconciliar.            |
| entitlements                   | id, buyer_id, product_id, license_id, order_item_id, status                          | derecho único por SKU/regla; versión adquirida. |
| downloads                      | entitlement_id, version_id, issued_at, expires_at, request_id                        | no guardar URL; hash referenciado.              |
| installation_reports           | buyer_id, version_id, result, reported_at                                            | único usuario/versión; declarado.               |
| reviews                        | buyer_id, product_id, rating, body, status, verified                                 | unique buyer/product; 1..5.                     |
| tickets / messages             | id, owner_id, order_id, category, priority, assignee, status, sla_due; message       | RLS por dueño y asignación.                     |
| reports / audit_events         | target_id, type, actor, decision, before_after, reason, timestamp, request_id        | registro restringido append-only.               |
| webhook_events / outbox / jobs | source, external_id, event_type, payload_ref, status, attempts, next_at, lease       | dedupe único; retry y DLQ.                      |
| legal_docs / configs           | type, version, effective_at, value, approver, status                                 | historial; cambio sin retroactividad.           |

El modelo es lógico, no DDL ejecutado. Para contabilidad legal,
fiscalidad y facturación se integrará sistema aprobado; ledger auxiliar
no sustituye libros oficiales.

ANEXO D / API

# Contrato de endpoints MVP

Prefijo /api/v1. JSON UTF-8; auth por cookie segura o sesión validada;
mutaciones con CSRF cuando aplique. Error uniforme: code, message,
correlationId, fieldErrors opcional. Idempotency-Key en acciones con
efecto económico/carga. OpenAPI deberá congelar esquemas concretos.

| **Método / ruta**                  | **Entrada → salida**                                      | **Permiso / error esperado**  |
| ---------------------------------- | --------------------------------------------------------- | ----------------------------- |
| GET /products                      | q, category, price, locale, cursor → items, nextCursor    | Público; 400 filtro inválido. |
| GET /products/:slug                | slug → ficha pública y versiones visibles                 | 404 no público.               |
| POST /seller/products              | metadata → productId, revision                            | Autor verificado; 422 campos. |
| POST /seller/products/:id/versions | semver, manifest → versionId                              | Dueño; 409 duplicado.         |
| POST /uploads                      | versionId, bytes, mime → uploadId, PUT URL, expiresAt     | Dueño; 413 tamaño.            |
| POST /uploads/:id/complete         | checksum → jobId, status                                  | Dueño; 409 objeto no válido.  |
| POST /versions/:id/submit          | revision, declarations → reviewId                         | Dueño; 422 validación.        |
| POST /quotes                       | productId, licenseId, country → quoteId, snapshot, expiry | Comprador; 409 indisponible.  |
| POST /checkout                     | quoteId, consents → orderId, checkoutUrl                  | Comprador; 409 expirado.      |
| POST /webhooks/stripe              | raw body + signature → ack                                | Firma PSP; 400 inválida.      |
| GET /orders/:id                    | orderId → status, amounts, documents                      | Dueño; 404 ajeno.             |
| POST /downloads                    | entitlementId, versionId → signedUrl, expiresAt, sha256   | Dueño; 403 revocado.          |
| POST /refund-requests              | orderId, reason, amount → requestId                       | Dueño; 422 inválido.          |
| POST /reviews /reports /tickets    | targetId, payload → id, status                            | Según política; 429 abuso.    |
| POST /admin/\*                     | action, target, reason, revision → result                 | RBAC+MFA; 403/409.            |

Prueba de contrato: error 401 sin sesión, 403/404 por autorización, 409
conflicto, 422 validación, 429 límites, 503 dependencia temporal. No
incluir stack trace o secretos. Los datos del proveedor no son autoridad
hasta verificar firma y estado.

ANEXO E / ESTADOS

# Máquinas de estado e invariantes

| **Agregado** | **Transiciones autorizadas**                                                                           | **Invariantes / compensación**                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Vendedor     | draft → onboarding → verified; restricted/suspended/closed                                             | Verificado no implica todas las capacidades. Bloquear venta si requisito PSP cae.                 |
| Versión      | draft → uploaded → scanning → review → approved → published; rejected/quarantined/withdrawn/superseded | Aprobar hash exacto; puntero público atómico; nueva versión en revisión no sustituye aprobada.    |
| Upload       | created → uploaded → verified → scanned; expired/failed                                                | No publicación por finalize cliente; limpieza y retry acotados.                                   |
| Pedido       | pending → paid / expired / failed; paid → refund_pending → partial/full refund; disputed independiente | Pago tardío reconciliado; no dar acceso hasta confirmado; historial no retrocede.                 |
| Pago         | created → requires_action/processing → succeeded/failed/cancelled                                      | Estado PSP verificado; cada intento único; impedir nuevo si incierto.                             |
| Derecho      | active → suspended/revoked; reactivation autorizada                                                    | Retiro ordinario no revoca; retiro crítico bloquea descarga afectada; copia local no controlable. |
| Refund       | requested → reviewing → approved/rejected → processing → succeeded/failed                              | No más del saldo reembolsable; compensar ledger solo tras confirmación.                           |
| Disputa      | open → evidence_submitted → won/lost                                                                   | Fecha límite y riesgo; reserva según contrato; no confundir con refund.                           |
| Ticket       | open → assigned → waiting → resolved → closed; reopen                                                  | SLA, responsable y motivo; mensajes privados.                                                     |
| Job          | pending → running → succeeded; retry_wait → pending; dead_letter                                       | Lease, backoff, dedupe; replay autorizado.                                                        |

## Concurrencia y consistencia

Bloqueo de fila o compare-and-swap en cambios de estado; constraints
únicas para idempotencia. Webhook inbox persiste antes de ack; procesar
fuera de orden consultando estado autorizado. La transacción de pago
confirma orden, derecho, asientos y outbox en conjunto. Si PSP y DB
divergen, reconciliar; nunca revertir un cargo borrando una fila.

ANEXO F / PRODUCTO PORTABLE

# Contrato de paquete y prueba de instalación

## ZIP de ejemplo (sin código comercial)

artifact.html · manifest.json · INSTALL.md · PROMPT.md · LICENSE.md ·
TESTS.md · assets/ (opcional) · examples/ (opcional) · CHANGELOG.md ·
THIRD_PARTY_NOTICES.md. No se presupone que Claude admita subir un ZIP
entero: extraer y adjuntar los formatos validados.

| **Campo manifest**         | **Tipo / ejemplo conceptual**             | **Regla**                                        |
| -------------------------- | ----------------------------------------- | ------------------------------------------------ |
| schemaVersion              | integer = 1                               | Rechazar esquema no soportado.                   |
| productId / version        | UUID / 1.0.0                              | Asignados y validados por servidor.              |
| type / entrypoint          | html / artifact.html                      | Ruta relativa dentro del paquete.                |
| locales                    | \[es, en\]                                | Idiomas reales de interfaz/documentación.        |
| compatibility              | array de plan, client, method, checkedAt  | Solo resultados de pruebas válidos.              |
| requirements               | array de capacidades / límites            | No credenciales ni servicios ocultos.            |
| dependencies / permissions | lista de dependencias, licencia, permisos | Declaración y escaneo.                           |
| installSteps               | array de pasos o referencia INSTALL.md    | Coinciden con versión.                           |
| files                      | path, size, sha256 por archivo            | Excluir auto-hash de manifest; hash ZIP externo. |
| licenseId                  | ID de texto versionado                    | Coincide con licencia de compra.                 |

## Prompt de instalación de referencia

«Reconstruye un artefacto interactivo a partir del archivo artifact.html
adjunto. Respeta las funciones, entradas y salidas documentadas en
TESTS.md. No añadas conexiones externas ni solicites credenciales. Si
una capacidad no está disponible, explica la incompatibilidad en lugar
de simular un resultado. Ejecuta las pruebas con los datos de ejemplo y
comunica las diferencias.» Adaptar y probar el prompt exacto por
versión.

## Evidencia de portabilidad

Ejemplo calculadora: fixture entrada 12 y 5, suma 17; entrada inválida
muestra error; reinicio vuelve al estado inicial. Registrar cuenta
independiente, plan, dispositivo, fecha, hash, resultado y duración. Si
Claude cambia el comportamiento, retirar sello y revalidar. La
reconstrucción generativa no garantiza resultado idéntico.

ANEXO G / FINANZAS

# Flujos de fondos y ejemplos de conciliación

Ejemplo exclusivamente ilustrativo, no dictamen fiscal ni tarifa PSP.
Base de 20 EUR; IVA hipotético 21% cuando aplicable; comisión 20% sobre
base; fee PSP hipotético 0,75 EUR soportado por plataforma. El contrato
fiscal determinará quién factura, recauda y contabiliza.

| **Partida**                  | **Venta** | **Reembolso total hipotético**    |
| ---------------------------- | --------- | --------------------------------- |
| Base comercial               | 20,00 EUR | −20,00 EUR                        |
| IVA ilustrativo              | 4,20 EUR  | −4,20 EUR                         |
| Cobro al cliente             | 24,20 EUR | −24,20 EUR                        |
| Comisión marketplace         | 4,00 EUR  | −4,00 EUR                         |
| Saldo bruto vendedor         | 16,00 EUR | −16,00 EUR                        |
| Fee PSP (supuesto)           | 0,75 EUR  | Puede no recuperarse              |
| Margen antes de otros costes | 3,25 EUR  | Coste residual según PSP/contrato |

## Conciliación y prueba

Para el modelo ilustrativo en el que plataforma controla cobro, el total
inicial 24,20 se distribuye en 4,20 impuesto a liquidar, 16,00
obligación al vendedor, 4,00 comisión antes de fee. El journal separa la
obligación del saldo PSP. Confirmar fee real mediante balance
transaction; payout bancario no es una venta nueva. En reembolso crear
asiento compensatorio y gestionar reversión de transferencia si procede.
Si el vendedor no tiene saldo, registrar excepción y aplicar política
aprobada; no ocultar déficit.

## Selección de modalidad Stripe Connect

| **Modalidad**              | **Uso a evaluar**                                | **Riesgo / decisión**                                         |
| -------------------------- | ------------------------------------------------ | ------------------------------------------------------------- |
| Direct charges             | Vendedor contrata directamente                   | Determinar cuenta que asume fees y disputas.                  |
| Destination charges        | Una venta a un vendedor, pago plataforma         | Evaluar responsabilidades, impuestos y reversión.             |
| Separate charges/transfers | Transferencia desacoplada o futuro multivendedor | Más conciliación y riesgo de saldo; no necesario por defecto. |

Antes de pagos reales: ADR firmado, contrato, matriz IVA, seller
eligibility, balance/reversal, refund y dispute probados. Stripe Connect
no resuelve automáticamente las obligaciones fiscales. No custodiar
fondos fuera del modelo PSP autorizado. \[4–6,12–13\]

ANEXO H / QA

# Plan de pruebas y evidencia mínima

| **ID de prueba** | **Escenario y resultado esperado**                                                   | **Requisitos** |
| ---------------- | ------------------------------------------------------------------------------------ | -------------- |
| E2E-01           | Autor verificado crea ZIP, escanea, revisa y publica; visitante ve versión correcta. | VEN/MOD/PKG    |
| E2E-02           | Compra sandbox, webhook confirma, ledger y licencia únicos; descarga hash correcto.  | ORD/PAY/LIB    |
| E2E-03           | Comprador reconstruye en cuenta independiente y fixture pasa.                        | POR/LIB        |
| E2E-04           | Compra gratis y repetición no duplican licencia ni cobro.                            | ORD-06         |
| NEG-01           | Usuario B solicita pedido, ZIP y ticket de A: denegado.                              | IAM-03/SEC     |
| NEG-02           | ZIP inválido, secreto, archivo sobredimensionado: cuarentena; sin publicación.       | PKG/MOD        |
| NEG-03           | Webhook inválido, repetido, perdido, desordenado: sin cargo/derecho duplicado.       | ORD/PAY/TEC    |
| NEG-04           | Pago tardío y cierre navegador: pedido recuperado; sin doble cobro.                  | ORD-04         |
| FIN-01           | Refund total/parcial y disputa: saldo y ledger conciliados.                          | PAY/SUP        |
| SEC-01           | Pruebas OWASP, acceso cruzado, XSS, CSRF, SSRF, secretos y MFA.                      | SEC/IAM        |
| RES-01           | Caída email, worker, storage, PSP y restauración: recuperación medida.               | TEC/OPS/NFR    |
| UAT-01           | 10 autores, 30 productos, 20 compradores; instalaciones y feedback medidos.          | TST/GTM        |
| GO-01            | Kill switch, smoke autorizado, acta y rollback sin pérdida de datos.                 | OPS/GATE       |

## Formato de caso de prueba

ID; requisito(s); escenario; precondición; fixture; pasos numerados;
resultado esperado; entorno/commit; resultado observado; evidencia;
severidad; tester y fecha; re-test. Estado inicial: NOT RUN. Defectos
Sev1 = pérdida de fondos/datos o acceso grave, Sev2 = flujo crítico
bloqueado, Sev3 = degradación con alternativa, Sev4 = cosmético. P0
requiere evidencia y cero Sev1/2 abiertos.

ANEXO I / OPERACIÓN

# Runbooks, alertas y recuperación

| **Señal**                          | **Respuesta inicial / responsable**                                                     | **Comprobación de cierre**                              |
| ---------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Pago incierto o doble intento      | Finanzas/tech: congelar reintento, consultar PSP, revisar inbox y orden; reconciliar.   | Una venta/derecho/asiento; cliente informado.           |
| Webhook backlog \> 5 min propuesto | Tech: revisar firma, cola, errores; replay autorizado desde fuente verificable.         | Backlog normal, sin duplicados.                         |
| Diferencia contable no explicada   | Finanzas: abrir excepción, pausar liquidación afectada, contrastar IDs.                 | Cierre con evidencia y asiento compensatorio si aplica. |
| ZIP sospechoso                     | Seguridad: bloquear versión, checkout y nuevas URLs; preservar hash y avisar afectados. | Revisión, remedio y re-test.                            |
| Claude incompatible                | Producto: retirar sello y ventas afectadas; publicar aviso, tickets y solución.         | Matriz nueva y prueba independiente.                    |
| Incidente de privacidad            | Seguridad/legal: contener, rotar, preservar, evaluar notificación y derechos.           | Informe, plazos y medidas correctivas.                  |
| Caída DB/R2                        | Tech: modo degradado; restaurar backup aislado, comprobar hash, replay PSP.             | RPO/RTO medidos; conciliación íntegra.                  |
| Payout fallido                     | Finanzas: comprobar requisitos PSP, avisar autor, evitar duplicado.                     | Estado confirmado y saldo reconciliado.                 |
| Coste anómalo                      | Operaciones: revisar tráfico/cargas, aplicar límites y alertas.                         | Consumo normal y causa documentada.                     |

## Políticas propuestas a aprobar

Alertas checkout y errores 5xx, descargas fallidas, cola, seguridad,
conciliación y presupuesto. RPO 24 h máximo propuesto y RTO 4 h, con
recuperación de eventos de dinero desde PSP; evaluar PITR para reducir
riesgo. Guardias y calendario reales antes de publicar SLA. Definir
plazos de retención por finalidad, no usar una sola política para
fiscalidad, fraude, tickets y logs.

ANEXO J / GOBIERNO

# Plan de trabajo y decisiones pendientes

| **Decisión / responsable**                | **Evidencia requerida**                                                                 | **Gate** |
| ----------------------------------------- | --------------------------------------------------------------------------------------- | -------- |
| D01 Marca, entidad / PO + legal           | Nombre, dominio, búsqueda marca, titularidad y contratos.                               | G0       |
| D02 Compatibilidad / tech                 | Matriz, 10 muestras originales, fallos y suite por formato.                             | G0       |
| D03 Fiscalidad y pagos / legal + finanzas | Proveedor contractual, IVA art. 9 bis, territorio, Connect, facturas, refunds/disputas. | G0/G2    |
| D04 Oferta/licencias / PO + legal         | Precio, comisión, personal/comercial, actualización, soporte, garantías.                | G2       |
| D05 Territorio y presupuesto / PO         | España/territorios, EUR, ES/EN, recursos, estimación y proveedores.                     | G1       |
| D06 Seguridad y operaciones / tech + ops  | Regiones, DPA, test seguridad, restore, runbooks y responsables.                        | G3       |
| D07 Demanda / PO                          | Entrevistas, disposición a pagar, coste adquisición, catálogo piloto y margen.          | G0/G4    |

## Orden de construcción y dependencias

G0: PoC + legal + demanda. G1: design system, auth, DB, entornos,
catálogo y publicación. G2: quote, checkout, PSP, ledger, licencia,
descarga, facturación y refunds. G3: seguridad, moderación, soporte,
backoffice, accesibilidad, observabilidad, restore. G4: UAT, catálogo,
smoke real autorizado y lanzamiento gradual. No estimar fecha sin
capacidad, presupuesto y resultado PoC.

## Conversión a backlog

Epic = área; issue = ID de requisito; subtareas UX, API, DB, UI, QA,
documentación según necesidad. Cada issue registra prioridad,
dependencias, dueño, criterios base/adicionales, evidencia, estimate y
estado. Asignar responsable nominal y aprobar Definition of Ready. El
alcance P1 se separa de la release MVP.

ANEXO K / PRODUCCIÓN

# Checklist y acta de Go / No-Go

No activar checkout hasta aprobación de todos los controles
obligatorios. Estado inicial de todos: pendiente. La aprobación de una
especificación no equivale a aprobación de producción.

| **Control**             | **Evidencia exigida**                                                   | **Dueño**      |
| ----------------------- | ----------------------------------------------------------------------- | -------------- |
| Portabilidad y derechos | 10 muestras, matriz vigente, pruebas de cada producto y dictamen marca. | Tech/legal     |
| Oferta y experiencia    | 30 productos/4 categorías propuestos, UX, fichas, legal, ES/EN.         | PO/UX          |
| Identidad y seguridad   | KYC, MFA/RLS, escaneo, pentest sin altos/críticos.                      | Tech/security  |
| Pagos/fiscal            | ADR, matriz fiscal, facturas, sandbox, smoke autorizado y conciliación. | Finanzas/legal |
| Entrega y soporte       | Entitlement, URL, hash, guía, tickets, remedios y SLA probado.          | QA/ops         |
| Infraestructura         | DNS/TLS, emails, entornos, CI/CD, secretos, alertas y restore.          | Tech/ops       |
| Calidad                 | 100% P0 pass, cero Sev1/2, UAT ≥90% instalación autónoma.               | QA/PO          |
| Lanzamiento             | Kill switch, rollback, soporte, presupuesto, comunicación y acta.       | PO/ops         |

## Plantilla de acta

Fecha / release SHA / entorno / alcance territorial / versión legal / P0
aprobados-total / defectos abiertos / reconciliación / catálogo /
resultado UAT / compatibilidad / riesgos residuales / responsable de
guardia / rollback / decisión GO o NO-GO / firmas PO, tech, QA,
finanzas, legal, operaciones.

## Hipercuidado inicial

Revisión diaria durante primeras dos semanas propuestas: conversión,
compras pendientes, conciliación, fallos de descarga, instalación
declarada, fraude, soporte, tiempos y coste. Parar nuevas ventas ante
incidente crítico, derecho no probado, saldo no explicado o
incompatibilidad esencial. Mantener acceso a compras seguras y webhooks;
reabrir tras corrección, retest y acta.

ANEXO L / FUENTES

# Referencias y límites de la especificación

Consulta documental selectiva: 8/12/2026. Las referencias apoyan
requisitos de diseño y deben revalidarse al implementar y antes de
lanzar. No se han ejecutado PoC, código, pagos, UAT, pentest ni revisión
legal. Referencias de V1 conservadas cuando pertinentes.

\[1\] Anthropic: What are artifacts and how do I use them? —
https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them

\[2\] Anthropic: Upload files to Claude —
https://support.claude.com/en/articles/8241126-upload-files-to-claude

\[3\] Anthropic: Legal Center — https://www.anthropic.com/legal

\[4\] Stripe Connect: tipos de cargos —
https://docs.stripe.com/connect/charges

\[5\] Reglamento 282/2011, art. 9 bis —
https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A02011R0282-20250414

\[6\] Your Europe: OSS —
https://europa.eu/youreurope/business/finance-and-tax/vat/one-stop-shop/index_en.htm

\[7\] RGPD, Reglamento (UE) 2016/679 —
https://eur-lex.europa.eu/eli/reg/2016/679/oj

\[8\] BOE: RDL 1/2007, texto consolidado y RDL 44/2026 —
https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555

\[9\] Comisión Europea: DAC7 —
https://taxation-customs.ec.europa.eu/taxation/tax-transparency-cooperation/administrative-co-operation-and-mutual-assistance/dac7_en

\[10\] BOE: Ley 11/2023, accesibilidad —
https://www.boe.es/diario_boe/txt.php?id=BOE-A-2023-11022

\[11\] DSA Reglamento (UE) 2022/2065 —
https://eur-lex.europa.eu/eli/reg/2022/2065

\[12\] Stripe: webhooks — https://docs.stripe.com/webhooks

\[13\] Stripe: cargos y transferencias separadas —
https://docs.stripe.com/connect/separate-charges-and-transfers

\[14\] Cloudflare R2: URLs firmadas —
https://developers.cloudflare.com/r2/api/s3/presigned-urls/

\[15\] OWASP: File Upload Cheat Sheet —
https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html

\[16\] BOE: RDL 44/2026, función desistimiento —
https://www.boe.es/buscar/act.php?id=BOE-A-2026-24702

Nota: la documentación de Anthropic diferencia artefactos legacy y
nuevos; no demuestra una importación nativa universal. La vigencia y
aplicabilidad de obligaciones legales y fiscales se verificará con
asesoría antes de ventas reales.
