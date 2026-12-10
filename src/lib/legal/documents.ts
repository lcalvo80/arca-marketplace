/*
 * Textos legales de Glivik. TODOS son borradores: deben revisarlos un abogado
 * antes del lanzamiento público (SPEC §10). Los datos de la empresa que aún no
 * existen van como [PENDIENTE: …]; no se inventan.
 */

export type LegalDoc = {
  slug: string;
  title: string;
  /** Una frase para el índice y la descripción de la página. */
  summary: string;
  /** Fecha de la última versión del borrador (AAAA-MM-DD). */
  updated: string;
  body: string;
};

const TITULAR = `- **Titular:** [PENDIENTE: nombre y apellidos del titular, persona física]
- **NIF:** [PENDIENTE: NIF]
- **Domicilio:** [PENDIENTE: domicilio]
- **Contacto:** [PENDIENTE: correo de contacto]`;

export const LEGAL_DOCS: readonly LegalDoc[] = [
  {
    slug: "terminos",
    title: "Términos de uso",
    summary: "Las normas para usar Glivik, comprar y vender artefactos.",
    updated: "2026-12-07",
    body: `## 1. Qué es Glivik

Glivik es un mercado en línea donde creadores independientes publican y venden artefactos digitales hechos con ayuda de IA (aplicaciones, paneles, plantillas y herramientas) y donde cualquier persona puede probarlos, conseguirlos gratis o comprarlos.

Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.

## 2. Quién presta el servicio

${TITULAR}

## 3. Cuenta

- Para conseguir o comprar artefactos necesitas una cuenta. Entras con un enlace a tu correo o con tu cuenta de Google o GitHub.
- Eres responsable de lo que se haga con tu cuenta. Avísanos si crees que alguien la usa sin permiso.
- Podemos suspender cuentas que incumplan estos términos, siempre explicando el motivo.

## 4. Comprar

- El precio que ves incluye el IVA aplicable. El pago lo procesa Stripe; Glivik no guarda los datos de tu tarjeta.
- Cada artefacto se entrega como contenido digital descargable desde tu biblioteca, con la licencia que indica su ficha (uso personal o comercial).
- Al comprar aceptas expresamente recibir el contenido de inmediato y, por eso, pierdes el derecho de desistimiento de 14 días (artículo 103.m de la Ley General para la Defensa de los Consumidores y Usuarios). Consulta la [política de reembolsos](/legal/reembolsos) para los casos de fallo técnico.

## 5. Vender

Para vender tienes que aceptar el [acuerdo de creador](/legal/acuerdo-creador). Cada artefacto y cada versión pasan una revisión antes de publicarse.

## 6. Uso aceptable

No está permitido:

- Subir código dañino (que robe datos, mine criptomonedas, engañe a quien lo usa o ataque a terceros).
- Publicar contenido que no sea tuyo o que no tengas derecho a vender.
- Usar Glivik para fraudes, spam o actividades ilegales.
- Intentar saltarse las medidas de seguridad de la plataforma.

El detalle está en la [política de contenido prohibido](/legal/contenido-prohibido). Si ves un producto que la incumple, usa «Denunciar este producto» en su ficha.

## 7. Contenido de los creadores

Los artefactos son obra de sus creadores. Glivik los revisa antes de publicarlos, pero no garantiza que funcionen para un fin concreto. La vista previa se muestra aislada del resto de la web por seguridad.

## 8. Responsabilidad

Glivik responde de prestar el servicio con diligencia. No responde de los daños causados por un uso de los artefactos distinto del descrito en su ficha. Nada de estos términos limita los derechos que te da la ley como consumidor.

## 9. Cambios

Si cambiamos estos términos, te lo avisaremos con antelación razonable. Los cambios no afectan a las compras ya hechas.

## 10. Ley aplicable

[PENDIENTE: ley aplicable y tribunales competentes, a revisar con el abogado].`,
  },
  {
    slug: "privacidad",
    title: "Política de privacidad",
    summary: "Qué datos tratamos, para qué y cuáles son tus derechos (RGPD).",
    updated: "2026-12-07",
    body: `## 1. Responsable

${TITULAR}

## 2. Qué datos tratamos y para qué

- **Correo, nombre de usuario y nombre visible:** para crear y mantener tu cuenta. Base legal: contrato.
- **Compras, descargas y licencias:** para entregarte lo que compras y atender reclamaciones. Base legal: contrato y obligación legal (facturación).
- **Datos de cobro de los creadores:** para pagarles sus ventas (los gestiona Stripe). Base legal: contrato.
- **Valoraciones, respuestas y favoritos:** para mostrar opiniones y guardar tus preferencias. Base legal: contrato.
- **Correo en la lista de espera:** para avisarte cuando abramos. Base legal: consentimiento.
- **Correos automáticos (venta, revisión, resumen semanal):** para informarte de lo que pasa con tu cuenta. Base legal: contrato e interés legítimo; puedes desactivar el resumen semanal en tu panel.

No vendemos tus datos ni los usamos para publicidad de terceros.

## 3. Con quién los compartimos

Solo con los proveedores que necesitamos para prestar el servicio, con contrato de encargado del tratamiento:

- **Supabase** (base de datos, cuentas y archivos). Región: [PENDIENTE: región del proyecto de producción].
- **Vercel** (alojamiento de la web).
- **Stripe** (pagos y cobros de creadores).
- **Resend** (envío de correos).
- **Sentry** (registro de errores técnicos, servidores en la UE). Recibe el error y la página donde ocurrió; lo configuramos para que no reciba tu correo, tu IP, cookies ni el contenido de formularios. Base legal: interés legítimo en que la web funcione.
- **PostHog** (estadísticas de uso, servidores en la UE). Si aceptas las cookies de medición, mide páginas vistas y si compartes un artefacto o te apuntas a la lista de espera, sin grabar sesiones ni lo que escribes. Base legal: consentimiento. Aparte, Glivik le envía recuentos anónimos (una venta, una publicación, un alta de creador) que no llevan tu nombre, tu correo ni ningún identificador tuyo.

Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo con las garantías previstas en el RGPD (cláusulas contractuales tipo o marco de privacidad UE–EE. UU.).

## 4. Cuánto tiempo

Mientras tengas cuenta. Los datos de compras se conservan el tiempo que exige la normativa fiscal y mercantil [PENDIENTE: plazos exactos].

## 5. Tus derechos

Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a [PENDIENTE: correo de privacidad]. Si no te atendemos bien, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).

## 6. Cookies

Ver la [política de cookies](/legal/cookies).`,
  },
  {
    slug: "cookies",
    title: "Política de cookies",
    summary: "Qué cookies usa Glivik y cómo cambiar tu elección.",
    updated: "2026-12-07",
    body: `## Qué cookies usamos

**Necesarias** (siempre activas, no requieren consentimiento):

- \`sb-…-auth-token\`: mantiene tu sesión iniciada. Dura hasta que cierras sesión.
- \`glivik_consent\`: recuerda tu elección sobre cookies. Dura 6 meses.
- \`glivik_locale\`: recuerda el idioma en que navegas (español o inglés). Dura 1 año.

Además, el navegador guarda en su almacenamiento local (\`theme\`) si prefieres el modo claro u oscuro. No sale de tu dispositivo.

**Medición** (solo si las aceptas):

- \`ph_…_posthog\`: estadísticas de uso de PostHog (servidores en la UE). Cuenta páginas vistas de forma agregada; no graba sesiones ni lo que escribes. Dura 1 año. Si no aceptas, PostHog ni siquiera se carga; si retiras tu consentimiento, deja de medir y borra tu identificador.

Si Glivik todavía no tiene activada esta herramienta, no se instala ninguna cookie de medición.

## Cambiar tu elección

Puedes cambiarla cuando quieras con el botón de abajo o desde el enlace «Cookies» del pie de página. Aceptar o rechazar es igual de fácil.`,
  },
  {
    slug: "acuerdo-creador",
    title: "Acuerdo del creador",
    summary: "Las condiciones para vender artefactos en Glivik.",
    updated: "2026-12-07",
    body: `## 1. Lo que publicas

- Publicas solo lo que has creado tú o tienes derecho a vender, incluidos los recursos que uses (fuentes, imágenes, librerías) y las condiciones de la herramienta de IA con la que lo hiciste.
- No subes código dañino: nada que robe datos, mine criptomonedas o engañe a quien lo usa.
- Cumples la [política de contenido prohibido](/legal/contenido-prohibido). Glivik la aplica al revisar y al atender denuncias.
- Describes con honestidad qué hace tu artefacto, qué necesita para funcionar y qué licencia das.

## 2. Revisión

Glivik revisa cada artefacto y cada versión antes de publicarlos. Puede rechazarlos o retirarlos si incumplen este acuerdo, siempre indicando el motivo. Quien ya compró un artefacto retirado lo conserva.

Si alguien denuncia tu artefacto y la denuncia es grave (código dañino, datos personales o contenido ilegal), Glivik puede suspenderlo de forma cautelar mientras lo revisa. Te avisamos de la decisión y de su motivo, nunca de quién denunció, y puedes pedir que la revise otra persona del equipo.

## 3. Precio, comisión e IVA

- Tú pones el precio (o lo ofreces gratis). El precio que ve el comprador incluye el IVA.
- Glivik cobra una comisión sobre el importe sin IVA de cada venta. La comisión vigente se muestra al hacerte creador y en tu panel de cobros.
- Glivik liquida el IVA de las ventas a consumidores de la UE como plataforma [PENDIENTE: confirmar el régimen con el asesor fiscal].

## 4. Cobros

Cobras a través de Stripe Connect. Tienes que completar la verificación de Stripe para recibir pagos. Stripe te ingresa el dinero según tu calendario de pagos.

## 5. Reembolsos

Si Glivik reembolsa una compra por un fallo técnico de tu artefacto (ver la [política de reembolsos](/legal/reembolsos)), la venta se descuenta de tus ingresos.

## 6. Licencia a Glivik

Nos das permiso para alojar, mostrar en vista previa y distribuir tu artefacto a quienes lo consigan, y para usar su título, portada y capturas para promocionarlo en Glivik y sus redes.

## 7. Baja

Puedes retirar tus artefactos cuando quieras. Quien ya los compró los conserva.`,
  },
  {
    slug: "reembolsos",
    title: "Política de reembolsos",
    summary: "Cuándo devolvemos el dinero de una compra.",
    updated: "2026-12-07",
    body: `## Desistimiento

Al comprar pides el acceso inmediato al contenido digital y aceptas que pierdes el derecho de desistimiento de 14 días. Por eso, en general, no hay devolución por cambiar de opinión.

## Cuándo sí devolvemos el dinero

- El archivo no se puede descargar o llega dañado y no se soluciona.
- El artefacto no hace lo que dice su ficha de forma clara y comprobable.
- Se te ha cobrado dos veces por error.

## Cómo pedirlo

Escribe a [PENDIENTE: correo de soporte] en los 14 días siguientes a la compra, con el número de pedido (lo tienes en «Mis pedidos») y qué ha fallado. Respondemos en [PENDIENTE: plazo de respuesta].

## Qué pasa después

Si se aprueba, devolvemos el importe completo por el mismo medio de pago y el artefacto deja de estar en tu biblioteca.`,
  },
  {
    slug: "aviso-legal",
    title: "Aviso legal",
    summary: "Datos del titular de Glivik (LSSI-CE).",
    updated: "2026-12-07",
    body: `## Titular del sitio

${TITULAR}
- **Registro:** no aplica; el titular es una persona física.

## Marcas

Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic. Las demás marcas citadas pertenecen a sus titulares.

## Propiedad intelectual

El diseño y el código de Glivik son de su titular. Los artefactos son de sus creadores, que los publican bajo la licencia indicada en cada ficha.

## Contenido de terceros

Glivik revisa los artefactos antes de publicarlos y retira con rapidez el contenido ilícito del que tenga conocimiento. Para avisarnos, usa «Denunciar este producto» en la ficha o escribe a [PENDIENTE: correo de contacto].`,
  },
  {
    slug: "contenido-prohibido",
    title: "Política de contenido prohibido",
    summary: "Qué no se puede vender en Glivik y cómo se denuncia un producto.",
    updated: "2026-12-09",
    body: `Esta política forma parte de los [términos de uso](/legal/terminos) y del [acuerdo del creador](/legal/acuerdo-creador). Se aplica a cada artefacto, a cada versión y a sus fichas.

## 1. Qué no se puede publicar

- **Código dañino:** nada que robe datos, mine criptomonedas, instale otros programas, se conecte a servidores no declarados para sacar información o ataque a terceros.
- **Robo o exposición de datos personales:** artefactos que recojan datos de otras personas sin su conocimiento, o que incluyan datos personales reales de terceros.
- **Infracción de derechos de autor o de marca:** obras, plantillas, imágenes, fuentes o código que no sean tuyos o que no tengas derecho a vender, y marcas usadas como si fueran propias.
- **Engaño o fraude:** fichas que prometen lo que el artefacto no hace, imitaciones de otros productos o servicios, o artefactos que piden pagos o datos con pretextos falsos.
- **Herramientas que piden credenciales de terceros:** artefactos que piden contraseñas, claves o tokens de otros servicios para usarlos por su cuenta.
- **Contenido ilegal:** cualquier contenido o finalidad ilegal según la ley aplicable.
- **Usos de alto riesgo sin evaluación:** herramientas para decisiones médicas, financieras, jurídicas o sobre personas (empleo, crédito, vivienda) no se publican sin una evaluación previa de Glivik.

### Categorías de alto riesgo

Estos artefactos se pueden publicar, pero pasan una **revisión reforzada** y su ficha y el propio artefacto deben avisar con claridad de sus límites:

- **Salud y medicina:** síntomas, dosis, dietas terapéuticas o cualquier consejo médico. Aviso: «No sustituye a un profesional sanitario».
- **Finanzas e inversión:** recomendaciones de inversión, trading o crédito. Aviso: «No es asesoramiento financiero».
- **Legal:** contratos, reclamaciones o escritos. Aviso: «No es asesoramiento jurídico».
- **Datos personales:** herramientas que recogen o tratan datos de otras personas. Deben explicar qué datos tratan, para qué y dónde se guardan.

## 2. Cómo lo aplicamos

- **Revisión previa:** una persona revisa cada artefacto y cada versión antes de publicarlos. Los casos dudosos se escalan a otra persona del equipo.
- **Denuncias:** cualquiera, con o sin cuenta, puede denunciar un producto desde su ficha («Denunciar este producto»). Recibe un número de denuncia y un acuse por correo.
- **Urgencia:** las denuncias por código dañino, datos personales o contenido ilegal se revisan primero.
- **Prueba:** al recibir una denuncia guardamos qué versión estaba a la venta y la huella de su paquete, para poder comprobarla aunque el creador la cambie.
- **Medidas proporcionales:** según la gravedad, pedimos un cambio al creador, suspendemos el producto de forma cautelar (sale del catálogo y no se puede comprar; quien ya lo compró lo conserva) o lo retiramos. El incumplimiento reiterado puede llevar a suspender la cuenta del creador.
- **Decisión motivada:** comunicamos la decisión y su motivo a quien denunció y, si actuamos, al creador.
- **Privacidad:** nunca decimos al creador quién lo denunció.

## 3. Recurso

Si no estás de acuerdo con una decisión, sea como denunciante o como creador, pide una nueva revisión desde la [ayuda](/help) indicando el número de la denuncia. La revisará otra persona del equipo. Esto no limita tu derecho a acudir a los tribunales o a otras vías que te reconozca la ley. [PENDIENTE: plazos de respuesta y vías extrajudiciales, a revisar con el abogado].`,
  },
];

export function getLegalDoc(slug: string): LegalDoc | undefined {
  return LEGAL_DOCS.find((d) => d.slug === slug);
}

/**
 * Versión de un texto legal que se guarda en el pedido al aceptarlo (ORD-01):
 * `terminos@2026-12-07`. Cambia sola al actualizar la fecha del documento.
 */
export function legalVersion(slug: "terminos" | "reembolsos"): string {
  const doc = getLegalDoc(slug);
  if (!doc) throw new Error(`Falta el documento legal ${slug}`);
  return `${doc.slug}@${doc.updated}`;
}
