import type { Locale } from "@/lib/i18n/locale";

/*
 * Textos de los correos en español e inglés (C9, ADR 0006). Cada persona los
 * recibe en el idioma que eligió en su cuenta. El inglés tiene el mismo tipo
 * que el español: si falta un texto, TypeScript avisa.
 */

const es = {
  lang: "es",
  footer:
    "Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.",
  welcome: {
    subject: "Te damos la bienvenida a Glivik",
    preview: "Tu cuenta en Glivik está lista.",
    heading: (name: string) => `¡Te damos la bienvenida a Glivik, ${name}!`,
    lead: "Glivik es el mercado de herramientas hechas con IA: plantillas, apps y artefactos listos para usar.",
    explore: "Explorar artefactos",
    creatorBefore:
      "¿Creas tus propios artefactos? Puedes venderlos en Glivik: ",
    creatorLink: "hazte creador",
  },
  purchase: {
    subject: (title: string) => `Gracias por tu compra: ${title}`,
    preview: (title: string) => `Ya tienes ${title} en tu biblioteca.`,
    heading: "¡Gracias por tu compra!",
    vat: (price: string) => `${price} (IVA incluido)`,
    library: "Ir a mi biblioteca",
    order: "Detalles del pedido:",
    receipt: "Stripe te envía el recibo en un correo aparte.",
    confirmation: "Confirmación de tu pedido",
    waiver: (date: string) =>
      `El ${date} pediste expresamente acceder de inmediato a este contenido digital y aceptaste que, por eso, pierdes el derecho de desistimiento de 14 días (artículo 103.m de la Ley General para la Defensa de los Consumidores y Usuarios).`,
    accepted: (terms: string, refunds: string) =>
      `Aceptaste los términos de uso (versión del ${terms}) y la política de reembolsos (versión del ${refunds}).`,
    guarantee:
      "Esto no afecta a tu garantía legal: si el artefacto no funciona como dice su ficha, puedes pedir desde tu pedido que se arregle, una rebaja o la devolución del dinero.",
  },
  sale: {
    subject: (title: string) => `Has vendido ${title}`,
    preview: (title: string) => `Has vendido ${title}.`,
    heading: "¡Has hecho una venta!",
    leadBefore: "Alguien ha comprado ",
    net: (net: string) => `Para ti, después de IVA y comisión: ${net}`,
    sales: "Ver mis ventas",
    payout: "Stripe te ingresa el dinero según tu calendario de pagos.",
  },
  review: {
    what: (title: string, version?: string) =>
      version ? `La versión ${version} de ${title}` : title,
    subject: (what: string, approved: boolean) =>
      approved ? `Publicado: ${what}` : `Necesita cambios: ${what}`,
    preview: (what: string, approved: boolean) =>
      approved ? `${what} ya está publicado.` : `${what} necesita cambios.`,
    heading: (approved: boolean): string =>
      approved ? "¡Aprobado!" : "Necesita cambios",
    lead: (what: string, approved: boolean) =>
      approved
        ? `${what} ha pasado la revisión y ya está publicado en Glivik.`
        : `${what} no se ha podido publicar todavía.`,
    reason: "Motivo de la revisión:",
    button: (approved: boolean): string =>
      approved ? "Ver la ficha" : "Revisar en mi panel",
    kitBefore: "Para anunciarlo tienes imágenes y textos listos en tu ",
    kitLink: "kit de lanzamiento",
    share: "Compártelo: desde la ficha tienes el botón «Compartir».",
    fix: "Cuando lo corrijas, vuelve a enviarlo a revisión.",
  },
  newVersion: {
    subject: (title: string, version: string) =>
      `Versión nueva de ${title} (${version})`,
    preview: (title: string, version: string) =>
      `${title} tiene una versión nueva (${version}).`,
    footerBefore:
      "Recibes este aviso porque lo pediste. Para dejar de recibirlo, pulsa «Dejar de avisarme» en ",
    footerLink: "la ficha",
    heading: (title: string) => `Versión nueva de ${title}`,
    available: (version: string) => `Ya está disponible la versión ${version}.`,
    changes: "Novedades:",
    library: "Ir a mi biblioteca",
    notYetBefore: "Si aún no lo tienes, puedes verlo en ",
    notYetLink: "su ficha",
  },
  weekly: {
    subject: "Tu semana en Glivik",
    preview: (sales: number) =>
      `Tu semana en Glivik: ${sales} ${sales === 1 ? "venta" : "ventas"}.`,
    footerBefore: "¿No quieres este resumen? Desactívalo en ",
    footerLink: "tu panel",
    heading: (name: string) => `Tu semana en Glivik, ${name}`,
    sales: "Ventas:",
    net: "Para ti, después de IVA y comisión:",
    reviews: "Valoraciones nuevas:",
    open: "Abrir mi panel",
  },
  ticket: {
    subject: (n: number, kind: "opened" | "reply" | "shared") =>
      kind === "opened"
        ? `Hemos recibido tu caso #${n}`
        : kind === "shared"
          ? `Caso #${n}: te pedimos ayuda`
          : `Respuesta en tu caso #${n}`,
    heading: (n: number) => `Caso #${n}`,
    lead: (kind: "opened" | "reply" | "shared"): string =>
      kind === "opened"
        ? "Hemos recibido tu caso. Te responderemos lo antes posible."
        : kind === "shared"
          ? "Soporte de Glivik te pide ayuda con un caso sobre uno de tus artefactos."
          : "Hay una respuesta nueva en tu caso.",
    view: "Ver el caso",
    keep: "Guarda este número: si nos escribes otra vez, indícalo para que sepamos de qué caso se trata.",
  },
  report: {
    subject: (
      n: number,
      kind: "received" | "decided" | "creator",
      title: string,
    ) =>
      kind === "received"
        ? `Hemos recibido tu denuncia #${n}`
        : kind === "decided"
          ? `Decisión sobre tu denuncia #${n}`
          : `Aviso de moderación sobre «${title}»`,
    heading: (n: number, kind: string, title: string) =>
      kind === "creator" ? `Aviso sobre «${title}»` : `Denuncia #${n}`,
    received: (title: string, reason: string) =>
      `Hemos recibido tu denuncia sobre «${title}» (motivo: ${reason}). La revisará una persona del equipo de moderación y te escribiremos con la decisión.`,
    keep: "Guarda este número. No compartimos tus datos con el creador del producto.",
    acted: (title: string) =>
      `Hemos revisado tu denuncia sobre «${title}» y hemos actuado.`,
    notFound: (title: string) =>
      `Hemos revisado tu denuncia sobre «${title}» y no hemos encontrado un incumplimiento.`,
    offSale: " El producto ya no está a la venta.",
    creator: (title: string, reason: string) =>
      `Hemos revisado una denuncia sobre tu producto «${title}» (motivo: ${reason}).`,
    creatorSuspended:
      " Lo hemos suspendido: no aparece en el catálogo ni se puede comprar mientras lo revisamos. Quien ya lo compró lo conserva.",
    policyBefore: "Repasa la ",
    policyLink: "política de contenido",
    appealLink: "recurrir",
    creatorAppealBefore: "Si no estás de acuerdo, puedes ",
    creatorAppealAfter:
      " durante seis meses. Lo revisará otra persona del equipo y te responderemos en un máximo de 72 horas.",
    reporterAppealBefore: "Si no estás de acuerdo, puedes ",
    reporterAppealMiddle:
      " durante seis meses con la cuenta con la que denunciaste. Si denunciaste sin cuenta, escríbenos desde la ",
    helpLink: "ayuda",
    reporterAppealAfter: (n: number) =>
      ` indicando el número #${n}. Lo revisará otra persona del equipo.`,
  },
  appeal: {
    subject: (n: number, kind: "received" | "decided") =>
      kind === "received"
        ? `Hemos recibido tu recurso (denuncia #${n})`
        : `Decisión sobre tu recurso (denuncia #${n})`,
    heading: (n: number) => `Recurso sobre la denuncia #${n}`,
    received: (title: string) =>
      `Hemos recibido tu recurso sobre «${title}». Lo revisará una persona del equipo distinta de la que decidió, y te responderemos en un máximo de 72 horas.`,
    overturned: (title: string) =>
      `Hemos revisado tu recurso sobre «${title}» y te damos la razón: cambiamos la decisión.`,
    upheld: (title: string) =>
      `Hemos revisado tu recurso sobre «${title}» y mantenemos la decisión.`,
    view: "Ver el recurso",
  },
  suspended: {
    subject: (title: string) => `Aviso sobre «${title}»`,
    lead: (title: string) =>
      `Hemos suspendido «${title}», que tienes en tu biblioteca, tras revisar una denuncia: ya no aparece en el catálogo ni se puede comprar.`,
    urgent:
      "El motivo afecta a la seguridad o a datos personales: te recomendamos dejar de usarlo.",
    refund:
      "Si lo compraste y te afecta, puedes pedir una devolución desde el pedido.",
    orders: "Ver mis pedidos",
  },
  security: {
    roleName: {
      moderator: "moderación",
      support: "soporte",
      finance: "finanzas",
    } as Record<string, string>,
    subjectGranted: (role: string) => `Tienes un rol nuevo en Glivik: ${role}`,
    subjectRevoked: (role: string) =>
      `Se ha retirado tu rol de ${role} en Glivik`,
    subjectAdmin: "Cambio de permisos en Glivik",
    granted: (role: string, actor: string) =>
      `@${actor} te ha dado el rol de ${role} en el equipo de Glivik.`,
    until: (date: string) => `Caduca el ${date}.`,
    revoked: (role: string, actor: string) =>
      `@${actor} ha retirado tu rol de ${role} en el equipo de Glivik.`,
    adminGranted: (actor: string, role: string, target: string) =>
      `@${actor} ha dado el rol de ${role} a @${target}.`,
    adminRevoked: (actor: string, role: string, target: string) =>
      `@${actor} ha retirado el rol de ${role} a @${target}.`,
    adminMfa: (actor: string, required: boolean) =>
      required
        ? `@${actor} ha empezado a exigir la verificación en dos pasos al equipo.`
        : `@${actor} ha dejado de exigir la verificación en dos pasos al equipo.`,
    notYou:
      "Si no esperabas este cambio, avisa al administrador y revisa la auditoría de Glivik.",
    audit: "Ver el equipo",
  },
};

export type EmailCopy = typeof es;

const en: EmailCopy = {
  lang: "en",
  footer:
    "Glivik is not affiliated with or endorsed by Anthropic. Claude is a trademark of Anthropic.",
  welcome: {
    subject: "Welcome to Glivik",
    preview: "Your Glivik account is ready.",
    heading: (name) => `Welcome to Glivik, ${name}!`,
    lead: "Glivik is the marketplace for tools made with AI: templates, apps and ready-to-use artifacts.",
    explore: "Explore artifacts",
    creatorBefore:
      "Do you make your own artifacts? You can sell them on Glivik: ",
    creatorLink: "become a creator",
  },
  purchase: {
    subject: (title) => `Thanks for your purchase: ${title}`,
    preview: (title) => `${title} is now in your library.`,
    heading: "Thanks for your purchase!",
    vat: (price) => `${price} (VAT included)`,
    library: "Go to my library",
    order: "Order details:",
    receipt: "Stripe sends you the receipt in a separate email.",
    confirmation: "Your order confirmation",
    waiver: (date) =>
      `On ${date} you expressly asked for immediate access to this digital content and accepted that, as a result, you lose the 14-day right of withdrawal (article 103.m of the Spanish General Law for the Defence of Consumers and Users).`,
    accepted: (terms, refunds) =>
      `You accepted the terms of use (version of ${terms}) and the refund policy (version of ${refunds}).`,
    guarantee:
      "This does not affect your legal guarantee: if the artifact does not work as its page says, you can ask from your order for a fix, a price reduction or your money back.",
  },
  sale: {
    subject: (title) => `You sold ${title}`,
    preview: (title) => `You sold ${title}.`,
    heading: "You made a sale!",
    leadBefore: "Someone bought ",
    net: (net) => `Yours, after VAT and fee: ${net}`,
    sales: "See my sales",
    payout: "Stripe pays the money out on your payout schedule.",
  },
  review: {
    what: (title, version) =>
      version ? `Version ${version} of ${title}` : title,
    subject: (what, approved) =>
      approved ? `Published: ${what}` : `Needs changes: ${what}`,
    preview: (what, approved) =>
      approved ? `${what} is now published.` : `${what} needs changes.`,
    heading: (approved) => (approved ? "Approved!" : "Needs changes"),
    lead: (what, approved) =>
      approved
        ? `${what} passed review and is now published on Glivik.`
        : `${what} couldn't be published yet.`,
    reason: "Review notes:",
    button: (approved) => (approved ? "See the listing" : "Review in my panel"),
    kitBefore: "To announce it, you have images and copy ready in your ",
    kitLink: "launch kit",
    share: "Share it: the listing has a “Share” button.",
    fix: "Once you fix it, send it to review again.",
  },
  newVersion: {
    subject: (title, version) => `New version of ${title} (${version})`,
    preview: (title, version) => `${title} has a new version (${version}).`,
    footerBefore:
      "You get this notice because you asked for it. To stop it, press “Stop notifying me” on ",
    footerLink: "the listing",
    heading: (title) => `New version of ${title}`,
    available: (version) => `Version ${version} is now available.`,
    changes: "What's new:",
    library: "Go to my library",
    notYetBefore: "If you don't have it yet, you can see it on ",
    notYetLink: "its listing",
  },
  weekly: {
    subject: "Your week on Glivik",
    preview: (sales) =>
      `Your week on Glivik: ${sales} ${sales === 1 ? "sale" : "sales"}.`,
    footerBefore: "Don't want this summary? Turn it off in ",
    footerLink: "your panel",
    heading: (name) => `Your week on Glivik, ${name}`,
    sales: "Sales:",
    net: "Yours, after VAT and fee:",
    reviews: "New reviews:",
    open: "Open my panel",
  },
  ticket: {
    subject: (n, kind) =>
      kind === "opened"
        ? `We've received your case #${n}`
        : kind === "shared"
          ? `Case #${n}: we need your help`
          : `New reply in your case #${n}`,
    heading: (n) => `Case #${n}`,
    lead: (kind) =>
      kind === "opened"
        ? "We've received your case. We'll reply as soon as possible."
        : kind === "shared"
          ? "Glivik support needs your help with a case about one of your artifacts."
          : "There's a new reply in your case.",
    view: "See the case",
    keep: "Keep this number: if you write to us again, include it so we know which case it is.",
  },
  report: {
    subject: (n, kind, title) =>
      kind === "received"
        ? `We've received your report #${n}`
        : kind === "decided"
          ? `Decision on your report #${n}`
          : `Moderation notice about “${title}”`,
    heading: (n, kind, title) =>
      kind === "creator" ? `Notice about “${title}”` : `Report #${n}`,
    received: (title, reason) =>
      `We've received your report about “${title}” (reason: ${reason}). A person on the moderation team will review it and we'll write to you with the decision.`,
    keep: "Keep this number. We don't share your details with the product's creator.",
    acted: (title) =>
      `We've reviewed your report about “${title}” and taken action.`,
    notFound: (title) =>
      `We've reviewed your report about “${title}” and found no breach.`,
    offSale: " The product is no longer for sale.",
    creator: (title, reason) =>
      `We've reviewed a report about your product “${title}” (reason: ${reason}).`,
    creatorSuspended:
      " We've suspended it: it isn't listed in the catalog and can't be bought while we review it. People who already bought it keep it.",
    policyBefore: "Please review the ",
    policyLink: "content policy",
    appealLink: "appeal",
    creatorAppealBefore: "If you disagree, you can ",
    creatorAppealAfter:
      " within six months. Another person on the team will review it and we'll reply within 72 hours.",
    reporterAppealBefore: "If you disagree, you can ",
    reporterAppealMiddle:
      " within six months with the account you reported from. If you reported without an account, write to us from the ",
    helpLink: "help page",
    reporterAppealAfter: (n) =>
      ` quoting number #${n}. Another person on the team will review it.`,
  },
  appeal: {
    subject: (n, kind) =>
      kind === "received"
        ? `We've received your appeal (report #${n})`
        : `Decision on your appeal (report #${n})`,
    heading: (n) => `Appeal on report #${n}`,
    received: (title) =>
      `We've received your appeal about “${title}”. A person on the team other than the one who decided will review it, and we'll reply within 72 hours.`,
    overturned: (title) =>
      `We've reviewed your appeal about “${title}” and agree with you: we're changing the decision.`,
    upheld: (title) =>
      `We've reviewed your appeal about “${title}” and are keeping the decision.`,
    view: "See the appeal",
  },
  suspended: {
    subject: (title) => `Notice about “${title}”`,
    lead: (title) =>
      `We've suspended “${title}”, which is in your library, after reviewing a report: it's no longer listed in the catalog and can't be bought.`,
    urgent:
      "The reason concerns security or personal data: we recommend you stop using it.",
    refund:
      "If you bought it and it affects you, you can request a refund from the order.",
    orders: "See my orders",
  },
  security: {
    roleName: {
      moderator: "moderation",
      support: "support",
      finance: "finance",
    },
    subjectGranted: (role) => `You have a new role on Glivik: ${role}`,
    subjectRevoked: (role) => `Your ${role} role on Glivik has been removed`,
    subjectAdmin: "Permission change on Glivik",
    granted: (role, actor) =>
      `@${actor} has given you the ${role} role on the Glivik team.`,
    until: (date) => `It expires on ${date}.`,
    revoked: (role, actor) =>
      `@${actor} has removed your ${role} role on the Glivik team.`,
    adminGranted: (actor, role, target) =>
      `@${actor} has given the ${role} role to @${target}.`,
    adminRevoked: (actor, role, target) =>
      `@${actor} has removed the ${role} role from @${target}.`,
    adminMfa: (actor, required) =>
      required
        ? `@${actor} now requires two-step verification for the team.`
        : `@${actor} no longer requires two-step verification for the team.`,
    notYou:
      "If you didn't expect this change, tell the administrator and check Glivik's audit log.",
    audit: "See the team",
  },
};

const COPY: Record<Locale, EmailCopy> = { es, en };

export function emailCopy(locale: Locale): EmailCopy {
  return COPY[locale];
}
