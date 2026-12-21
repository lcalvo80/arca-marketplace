/*
 * Textos legales de Glivik. TODOS son borradores: deben revisarlos un abogado
 * antes del lanzamiento público (SPEC §10). Los datos de la empresa que aún no
 * existen van como [PENDIENTE: …]; no se inventan.
 */

import { CONSENT_COOKIE } from "@/lib/consent";
import { LOCALE_COOKIE } from "@/lib/i18n/locale";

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
    updated: "2026-12-09",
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
- Al comprar pides expresamente recibir el contenido de inmediato y aceptas que, por eso, pierdes el derecho de desistimiento de 14 días (artículo 103.m de la Ley General para la Defensa de los Consumidores y Usuarios). Te lo confirmamos en el correo de compra, con la fecha y las versiones de estos términos y de la política de reembolsos que aceptaste.
- Perder el desistimiento no afecta a tu garantía legal: si el artefacto no funciona como dice su ficha, tienes los remedios de la [política de reembolsos](/legal/reembolsos).
- [PENDIENTE: por ahora solo se venden a compradores con dirección en España; confirmar con el asesor fiscal antes de abrir otros países].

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

Los artefactos son obra de sus creadores. Glivik los vende en su propio nombre y por cuenta de cada creador, y los revisa antes de publicarlos. Glivik responde ante ti de que el artefacto sea conforme con lo que dice su ficha (garantía legal); no garantiza que sirva para un fin que la ficha no menciona. La vista previa se muestra aislada del resto de la web por seguridad.

Las actualizaciones que publique el creador te llegan sin coste a tu biblioteca, donde también puedes descargar las versiones anteriores, salvo las que se retiren por seguridad (en ese caso te avisamos).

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
    updated: "2026-12-21",
    body: `## 1. Responsable

${TITULAR}

## 2. Qué datos tratamos y para qué

- **Correo, nombre de usuario y nombre visible:** para crear y mantener tu cuenta. Base legal: contrato.
- **Compras, descargas y licencias:** para entregarte lo que compras y atender reclamaciones. Base legal: contrato y obligación legal (facturación).
- **Datos de cobro de los creadores:** para pagarles sus ventas (los gestiona Stripe). Base legal: contrato.
- **Valoraciones, respuestas y favoritos:** para mostrar opiniones y guardar tus preferencias. Base legal: contrato.
- **Disputas de pago (contracargos):** si reclamas un cargo de Glivik a tu banco, enviamos a Stripe, y Stripe a tu banco, las pruebas del pedido: tu correo y tu nombre de usuario, la fecha del pago, las versiones de los términos y de la política de reembolsos que aceptaste (con la renuncia al desistimiento), el registro de tus descargas y las solicitudes de devolución que hiciste. Antes de enviarlas las revisa una persona del equipo de finanzas. Base legal: interés legítimo en defender el cobro frente a la reclamación [PENDIENTE: confirmar la base legal con el abogado].
- **Correo en la lista de espera:** para avisarte cuando abramos. Base legal: consentimiento.
- **Encuesta opcional de la lista de espera** (qué herramientas te interesan, cuánto pagarías y un comentario libre): para decidir qué traer primero al catálogo. Es anónima: no se guarda con tu correo ni con tu cuenta. Base legal: consentimiento.
- **Correos automáticos (venta, revisión, resumen semanal):** para informarte de lo que pasa con tu cuenta. Base legal: contrato e interés legítimo; puedes desactivar el resumen semanal en tu panel.

No vendemos tus datos ni los usamos para publicidad de terceros.

## 3. Con quién los compartimos

Solo con los proveedores que necesitamos para prestar el servicio, con contrato de encargado del tratamiento:

- **Supabase** (base de datos, cuentas y archivos). Región: [PENDIENTE: región del proyecto de producción].
- **Vercel** (alojamiento de la web). Si aceptas las cookies de medición, también cuenta las visitas por página y mide la velocidad de carga (Vercel Analytics y Speed Insights). No instala cookies y recibe la dirección de la página sin sus parámetros. Base legal: consentimiento.
- **Stripe** (pagos, cobros de creadores y disputas de pago). En una disputa, Stripe entrega las pruebas al banco que la abrió.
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
    updated: "2026-12-21",
    body: `## Qué cookies usamos

**Necesarias** (siempre activas, no requieren consentimiento):

- \`sb-…-auth-token\`: mantiene tu sesión iniciada. Dura hasta que cierras sesión.
- \`${CONSENT_COOKIE}\`: recuerda tu elección sobre cookies. Dura 6 meses.
- \`${LOCALE_COOKIE}\`: recuerda el idioma en que navegas (español o inglés). Dura 1 año.

Además, el navegador guarda en su almacenamiento local (\`theme\`) si prefieres el modo claro u oscuro. No sale de tu dispositivo.

**Medición** (solo si las aceptas):

- \`ph_…_posthog\`: estadísticas de uso de PostHog (servidores en la UE). Cuenta páginas vistas de forma agregada; no graba sesiones ni lo que escribes. Dura 1 año. Si no aceptas, PostHog ni siquiera se carga; si retiras tu consentimiento, deja de medir y borra tu identificador.

Con el mismo consentimiento, Vercel Analytics y Speed Insights cuentan las visitas por página y miden la velocidad de carga. No instalan cookies ni guardan nada en tu dispositivo; si no aceptas, no se cargan.

Si Glivik todavía no tiene activadas estas herramientas, no se instala ninguna cookie de medición.

## Cambiar tu elección

Puedes cambiarla cuando quieras con el botón de abajo o desde el enlace «Cookies» del pie de página. Aceptar o rechazar es igual de fácil.`,
  },
  {
    slug: "acuerdo-creador",
    title: "Acuerdo del creador",
    summary: "Las condiciones para vender artefactos en Glivik.",
    updated: "2026-12-09",
    body: `## 1. Lo que publicas

- Publicas solo lo que has creado tú o tienes derecho a vender, incluidos los recursos que uses (fuentes, imágenes, librerías) y las condiciones de la herramienta de IA con la que lo hiciste.
- No subes código dañino: nada que robe datos, mine criptomonedas o engañe a quien lo usa.
- Cumples la [política de contenido prohibido](/legal/contenido-prohibido). Glivik la aplica al revisar y al atender denuncias.
- Describes con honestidad qué hace tu artefacto, qué necesita para funcionar y qué licencia das.

## 2. Revisión

Glivik revisa cada artefacto y cada versión antes de publicarlos. Puede rechazarlos o retirarlos si incumplen este acuerdo, siempre indicando el motivo. Quien ya compró un artefacto retirado lo conserva.

Si alguien denuncia tu artefacto y la denuncia es grave (código dañino, datos personales o contenido ilegal), Glivik puede suspenderlo de forma cautelar mientras lo revisa. Te avisamos de la decisión y de su motivo, nunca de quién denunció, y puedes pedir que la revise otra persona del equipo.

## 3. Quién vende y cómo se reparte

- Glivik vende tus artefactos **en su propio nombre y por tu cuenta** (comisionista). Por eso Glivik factura al comprador, cobra el IVA y lo ingresa a Hacienda.
- Tú pones el precio (o lo ofreces gratis). El precio que ve el comprador incluye el IVA.
- De cada venta te corresponde el importe sin IVA menos la comisión de Glivik. La comisión vigente se muestra al hacerte creador y en tu panel de cobros.
- Si tú tienes que repercutir IVA por lo que cobras de Glivik, se te suma a tu parte. [PENDIENTE: confirmar con el asesor fiscal el tratamiento del IVA y de la retención de IRPF de los creadores].
- Glivik emite en tu nombre la factura de lo que te paga (autofacturación). Al aceptar este acuerdo la autorizas, y puedes rechazar cada factura en los [PENDIENTE: plazo] días siguientes a recibirla. Para eso necesitamos tu nombre o razón social, tu NIF y tu domicilio fiscal.
- [PENDIENTE: por ahora Glivik solo vende a compradores con dirección en España].

## 4. Cobros

Cobras a través de Stripe Connect. Tienes que completar la verificación de Stripe para recibir pagos. Stripe te ingresa el dinero según tu calendario de pagos.

## 5. Reembolsos y garantía

Glivik responde ante el comprador de que tu artefacto funcione como dice su ficha, durante el plazo de la garantía legal. Si hay que arreglarlo, rebajar el precio o devolver el dinero por un fallo de tu artefacto (ver la [política de reembolsos](/legal/reembolsos)), Glivik te lo pide primero y, si no se resuelve, descuenta de tus ingresos la parte que te correspondía de esa venta.

## 6. Licencias

- **A Glivik.** Nos das una licencia mundial, no exclusiva y gratuita, durante todo el tiempo que duren tus derechos, para alojar, reproducir, mostrar en vista previa, distribuir y vender tu artefacto, y para usar su título, portada y capturas para promocionarlo en Glivik y sus redes. Glivik puede encargar estas tareas a sus proveedores (alojamiento, pagos, correo).
- **A cada comprador.** Cada venta concede al comprador una licencia mundial, no exclusiva e indefinida, del tipo que indica la ficha:
  - **Uso personal:** usar y modificar el artefacto para sí, sin revenderlo ni redistribuirlo.
  - **Uso comercial:** además, usarlo en su trabajo o con sus clientes, sin revender ni redistribuir el artefacto como tal.
- Las licencias de los compradores no terminan aunque retires el artefacto o te des de baja.

## 7. Lo que garantizas

Garantizas que tienes los derechos para publicar y vender lo que subes. Si un tercero reclama a Glivik por algo que hayas subido sin derecho, nos ayudarás a defendernos y nos compensarás los daños que esa reclamación nos cause, salvo que Glivik haya actuado con culpa.

## 8. Cambios en este acuerdo

Te avisaremos por correo de cualquier cambio con al menos 15 días de antelación, salvo que una ley nos obligue a cambiarlo antes. Si no estás de acuerdo, puedes darte de baja antes de que entre en vigor.

## 9. Cómo ordenamos los artefactos

Por defecto, Glivik ordena los artefactos así: primero, lo bien que encajan con lo que se busca; después, los destacados que elige el equipo; después, los más vendidos, y por último, los más recientes. Quien compra puede ordenar también por novedad, ventas, valoración o precio. Nadie paga por aparecer más arriba.

## 10. Baja

Puedes retirar tus artefactos cuando quieras. Quien ya los compró los conserva.`,
  },
  {
    slug: "reembolsos",
    title: "Política de reembolsos",
    summary: "Cuándo devolvemos el dinero de una compra.",
    updated: "2026-12-09",
    body: `## Desistimiento

Al comprar pides el acceso inmediato al contenido digital y aceptas que pierdes el derecho de desistimiento de 14 días. Te lo confirmamos en el correo de compra. Por eso no hay devolución solo por cambiar de opinión.

Si al comprar no diste ese consentimiento, puedes desistir en los 14 días siguientes a la compra sin dar explicaciones.

## Garantía legal

Perder el desistimiento no afecta a tu garantía legal. Glivik responde de que el artefacto que compras:

- se pueda descargar y llegue completo;
- funcione como dice su ficha;
- sea compatible con lo que la ficha dice que necesita.

Tienes esta garantía durante **2 años** desde la compra. Si el fallo aparece durante el primer año, se presume que ya existía al comprar, salvo que Glivik demuestre lo contrario.

## Qué podemos hacer

1. **Arreglarlo:** que el creador corrija el artefacto, sin coste para ti y en un plazo razonable.
2. Si no se puede arreglar, no se arregla a tiempo o el fallo es grave: **rebajar el precio** o **devolverte el dinero**, a tu elección.

Si se te ha cobrado dos veces por error, te devolvemos el cobro duplicado.

## Cómo pedirlo

Desde «Mis pedidos», abre el pedido y pulsa «Solicitar una devolución». Indica qué ha fallado. Respondemos en un máximo de 72 horas.

También puedes escribir a [PENDIENTE: correo de soporte] con el número de pedido.

## Qué pasa después

Si se devuelve el dinero, lo devolvemos por el mismo medio de pago y el artefacto deja de estar en tu biblioteca. Si se rebaja el precio, te devolvemos la diferencia y conservas el artefacto.`,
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
