import { A, ButtonLink, EmailLayout, Heading, Quote, Text } from "./layout";

/* Plantillas de correo de Arca. Solo reciben datos ya preparados (textos y URL). */

export function Welcome({
  name,
  exploreUrl,
  creatorUrl,
}: {
  name: string;
  exploreUrl: string;
  creatorUrl: string;
}) {
  return (
    <EmailLayout preview="Tu cuenta en Arca está lista.">
      <Heading>¡Te damos la bienvenida a Arca, {name}!</Heading>
      <Text>
        Arca es el mercado de herramientas hechas con IA: plantillas, apps y
        artefactos listos para usar.
      </Text>
      <ButtonLink href={exploreUrl}>Explorar artefactos</ButtonLink>
      <Text muted>
        ¿Creas tus propios artefactos? Puedes venderlos en Arca:{" "}
        <A href={creatorUrl}>hazte creador</A>.
      </Text>
    </EmailLayout>
  );
}

export function SignInLink({
  url,
  firstTime,
}: {
  url: string;
  firstTime: boolean;
}) {
  return (
    <EmailLayout preview="Tu enlace para entrar en Arca.">
      <Heading>
        {firstTime ? "Confirma tu correo" : "Tu enlace para entrar"}
      </Heading>
      <Text>
        {firstTime
          ? "Pulsa el botón para confirmar tu correo y entrar en Arca."
          : "Pulsa el botón para entrar en Arca. No necesitas contraseña."}
      </Text>
      <ButtonLink href={url}>Entrar en Arca</ButtonLink>
      <Text muted>
        El enlace caduca en 1 hora y solo sirve una vez. Si no lo has pedido tú,
        ignora este correo.
      </Text>
    </EmailLayout>
  );
}

export function Purchase({
  title,
  price,
  libraryUrl,
  orderUrl,
}: {
  title: string;
  price: string;
  libraryUrl: string;
  orderUrl: string;
}) {
  return (
    <EmailLayout preview={`Ya tienes ${title} en tu biblioteca.`}>
      <Heading>¡Gracias por tu compra!</Heading>
      <Text>
        <strong>{title}</strong>
      </Text>
      <Text muted>{price} (IVA incluido)</Text>
      <ButtonLink href={libraryUrl}>Ir a mi biblioteca</ButtonLink>
      <Text muted>
        Detalles del pedido: <A href={orderUrl}>{orderUrl}</A>
      </Text>
      <Text muted>Stripe te envía el recibo en un correo aparte.</Text>
    </EmailLayout>
  );
}

export function Sale({
  title,
  net,
  salesUrl,
}: {
  title: string;
  net: string;
  salesUrl: string;
}) {
  return (
    <EmailLayout preview={`Has vendido ${title}.`}>
      <Heading>¡Has hecho una venta!</Heading>
      <Text>
        Alguien ha comprado <strong>{title}</strong>.
      </Text>
      <Text muted>Para ti, después de IVA y comisión: {net}</Text>
      <ButtonLink href={salesUrl}>Ver mis ventas</ButtonLink>
      <Text muted>
        Stripe te ingresa el dinero según tu calendario de pagos.
      </Text>
    </EmailLayout>
  );
}

export function ReviewResult({
  title,
  version,
  approved,
  reason,
  url,
  kitUrl,
}: {
  title: string;
  /** Kit de lanzamiento (solo al aprobar un artefacto nuevo). */
  kitUrl?: string;
  /** Solo si se revisaba una versión nueva. */
  version?: string;
  approved: boolean;
  reason?: string | null;
  url: string;
}) {
  const what = version ? `La versión ${version} de ${title}` : title;
  return (
    <EmailLayout
      preview={
        approved ? `${what} ya está publicado.` : `${what} necesita cambios.`
      }
    >
      <Heading>{approved ? "¡Aprobado!" : "Necesita cambios"}</Heading>
      <Text>
        {approved
          ? `${what} ha pasado la revisión y ya está publicado en Arca.`
          : `${what} no se ha podido publicar todavía.`}
      </Text>
      {!approved && reason ? (
        <>
          <Text muted>Motivo de la revisión:</Text>
          <Quote>{reason}</Quote>
        </>
      ) : null}
      <ButtonLink href={url}>
        {approved ? "Ver la ficha" : "Revisar en mi panel"}
      </ButtonLink>
      {approved ? (
        <Text muted>
          {kitUrl ? (
            <>
              Para anunciarlo tienes imágenes y textos listos en tu{" "}
              <A href={kitUrl}>kit de lanzamiento</A>.
            </>
          ) : (
            "Compártelo: desde la ficha tienes el botón «Compartir»."
          )}
        </Text>
      ) : (
        <Text muted>Cuando lo corrijas, vuelve a enviarlo a revisión.</Text>
      )}
    </EmailLayout>
  );
}

export function NewVersion({
  title,
  version,
  changelog,
  libraryUrl,
  artifactUrl,
}: {
  title: string;
  version: string;
  changelog: string | null;
  libraryUrl: string;
  artifactUrl: string;
}) {
  return (
    <EmailLayout
      preview={`${title} tiene una versión nueva (${version}).`}
      footer={
        <>
          Recibes este aviso porque lo pediste. Para dejar de recibirlo, pulsa
          «Dejar de avisarme» en <A href={artifactUrl}>la ficha</A>.
        </>
      }
    >
      <Heading>Versión nueva de {title}</Heading>
      <Text>Ya está disponible la versión {version}.</Text>
      {changelog ? (
        <>
          <Text muted>Novedades:</Text>
          <Quote>{changelog}</Quote>
        </>
      ) : null}
      <ButtonLink href={libraryUrl}>Ir a mi biblioteca</ButtonLink>
      <Text muted>
        Si aún no lo tienes, puedes verlo en <A href={artifactUrl}>su ficha</A>.
      </Text>
    </EmailLayout>
  );
}

export function WeeklySummary({
  name,
  sales,
  net,
  reviews,
  dashboardUrl,
  settingsUrl,
}: {
  name: string;
  sales: number;
  /** Importes ya formateados, uno por moneda. */
  net: string[];
  reviews: number;
  dashboardUrl: string;
  settingsUrl: string;
}) {
  return (
    <EmailLayout
      preview={`Tu semana en Arca: ${sales} ${sales === 1 ? "venta" : "ventas"}.`}
      footer={
        <>
          ¿No quieres este resumen? Desactívalo en{" "}
          <A href={settingsUrl}>tu panel</A>.
        </>
      }
    >
      <Heading>Tu semana en Arca, {name}</Heading>
      <Text>
        Ventas: <strong>{sales}</strong>
      </Text>
      {net.length > 0 ? (
        <Text>
          Para ti, después de IVA y comisión: <strong>{net.join(" · ")}</strong>
        </Text>
      ) : null}
      <Text>
        Valoraciones nuevas: <strong>{reviews}</strong>
      </Text>
      <ButtonLink href={dashboardUrl}>Abrir mi panel</ButtonLink>
    </EmailLayout>
  );
}

/**
 * Aviso de un caso de soporte (SUP-03). Solo lleva el número y un enlace: el
 * contenido del caso no viaja por correo.
 */
export function TicketUpdate({
  number,
  kind,
  ticketUrl,
}: {
  number: number;
  kind: "opened" | "reply" | "shared";
  ticketUrl: string | null;
}) {
  const lead =
    kind === "opened"
      ? "Hemos recibido tu caso. Te responderemos lo antes posible."
      : kind === "shared"
        ? "Soporte de Arca te pide ayuda con un caso sobre uno de tus artefactos."
        : "Hay una respuesta nueva en tu caso.";
  return (
    <EmailLayout preview={`Caso #${number}`}>
      <Heading>Caso #{number}</Heading>
      <Text>{lead}</Text>
      {ticketUrl ? (
        <ButtonLink href={ticketUrl}>Ver el caso</ButtonLink>
      ) : (
        <Text muted>
          Guarda este número: si nos escribes otra vez, indícalo para que
          sepamos de qué caso se trata.
        </Text>
      )}
    </EmailLayout>
  );
}

/**
 * Denuncias (MOD-05). «received»: acuse a quien denunció. «decided»: decisión
 * motivada a quien denunció. «creator»: aviso al creador cuando se actúa sobre
 * su producto; nunca dice quién denunció.
 */
export function ReportUpdate({
  number,
  kind,
  artifactTitle,
  reason,
  decision,
  outcome,
  suspended,
  helpUrl,
  policyUrl,
  appealUrl,
}: {
  number: number;
  kind: "received" | "decided" | "creator";
  artifactTitle: string;
  reason: string;
  decision: string | null;
  outcome: "resolved" | "dismissed" | null;
  suspended: boolean;
  helpUrl: string;
  policyUrl: string;
  /** Página del recurso (MOD-05): seis meses para recurrir. */
  appealUrl: string;
}) {
  const heading =
    kind === "creator"
      ? `Aviso sobre «${artifactTitle}»`
      : `Denuncia #${number}`;
  return (
    <EmailLayout preview={heading}>
      <Heading>{heading}</Heading>
      {kind === "received" ? (
        <>
          <Text>
            Hemos recibido tu denuncia sobre «{artifactTitle}» (motivo: {reason}
            ). La revisará una persona del equipo de moderación y te
            escribiremos con la decisión.
          </Text>
          <Text muted>
            Guarda este número. No compartimos tus datos con el creador del
            producto.
          </Text>
        </>
      ) : kind === "decided" ? (
        <>
          <Text>
            {outcome === "resolved"
              ? `Hemos revisado tu denuncia sobre «${artifactTitle}» y hemos actuado.`
              : `Hemos revisado tu denuncia sobre «${artifactTitle}» y no hemos encontrado un incumplimiento.`}
            {suspended ? " El producto ya no está a la venta." : ""}
          </Text>
          {decision ? <Quote>{decision}</Quote> : null}
        </>
      ) : (
        <>
          <Text>
            Hemos revisado una denuncia sobre tu producto «{artifactTitle}»
            (motivo: {reason}).
            {suspended
              ? " Lo hemos suspendido: no aparece en el catálogo ni se puede comprar mientras lo revisamos. Quien ya lo compró lo conserva."
              : ""}
          </Text>
          {decision ? <Quote>{decision}</Quote> : null}
          <Text muted>
            Repasa la <A href={policyUrl}>política de contenido</A>.
          </Text>
        </>
      )}
      {kind === "creator" ? (
        <Text muted>
          Si no estás de acuerdo, puedes <A href={appealUrl}>recurrir</A>{" "}
          durante seis meses. Lo revisará otra persona del equipo y te
          responderemos en un máximo de 72 horas.
        </Text>
      ) : kind === "decided" && outcome === "dismissed" ? (
        <Text muted>
          Si no estás de acuerdo, puedes <A href={appealUrl}>recurrir</A>{" "}
          durante seis meses con la cuenta con la que denunciaste. Si
          denunciaste sin cuenta, escríbenos desde la{" "}
          <A href={helpUrl}>ayuda</A> indicando el número #{number}. Lo revisará
          otra persona del equipo.
        </Text>
      ) : null}
    </EmailLayout>
  );
}

/**
 * Recurso contra una decisión de moderación (MOD-05). «received»: acuse con
 * el plazo de respuesta. «decided»: resultado motivado.
 */
export function AppealUpdate({
  number,
  kind,
  artifactTitle,
  overturned,
  decision,
  appealUrl,
}: {
  number: number;
  kind: "received" | "decided";
  artifactTitle: string;
  overturned: boolean;
  decision: string | null;
  appealUrl: string;
}) {
  return (
    <EmailLayout preview={`Recurso sobre la denuncia #${number}`}>
      <Heading>Recurso sobre la denuncia #{number}</Heading>
      {kind === "received" ? (
        <Text>
          Hemos recibido tu recurso sobre «{artifactTitle}». Lo revisará una
          persona del equipo distinta de la que decidió, y te responderemos en
          un máximo de 72 horas.
        </Text>
      ) : (
        <>
          <Text>
            {overturned
              ? `Hemos revisado tu recurso sobre «${artifactTitle}» y te damos la razón: cambiamos la decisión.`
              : `Hemos revisado tu recurso sobre «${artifactTitle}» y mantenemos la decisión.`}
          </Text>
          {decision ? <Quote>{decision}</Quote> : null}
        </>
      )}
      <ButtonLink href={appealUrl}>Ver el recurso</ButtonLink>
    </EmailLayout>
  );
}

/**
 * Aviso a quien compró un producto que se ha suspendido por una denuncia
 * (MOD-05). No dice quién denunció.
 */
export function SuspendedForBuyer({
  artifactTitle,
  urgent,
  ordersUrl,
}: {
  artifactTitle: string;
  /** Motivos de seguridad (malware, datos personales, ilegal). */
  urgent: boolean;
  ordersUrl: string;
}) {
  return (
    <EmailLayout preview={`Aviso sobre «${artifactTitle}»`}>
      <Heading>Aviso sobre «{artifactTitle}»</Heading>
      <Text>
        Hemos suspendido «{artifactTitle}», que tienes en tu biblioteca, tras
        revisar una denuncia: ya no aparece en el catálogo ni se puede comprar.
      </Text>
      {urgent ? (
        <Text>
          El motivo afecta a la seguridad o a datos personales: te recomendamos
          dejar de usarlo.
        </Text>
      ) : null}
      <Text muted>
        Si lo compraste y te afecta, puedes pedir una devolución desde el
        pedido.
      </Text>
      <ButtonLink href={ordersUrl}>Ver mis pedidos</ButtonLink>
    </EmailLayout>
  );
}
