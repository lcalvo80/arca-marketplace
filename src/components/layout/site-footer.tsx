import Link from "next/link";

const LINKS = [
  { href: "/creators", label: "Vender en Arca" },
  { href: "/waitlist", label: "Lista de espera" },
  { href: "/press", label: "Prensa" },
  { href: "/legal/terminos", label: "Términos" },
  { href: "/legal/privacidad", label: "Privacidad" },
  { href: "/legal/cookies", label: "Cookies" },
  { href: "/legal/reembolsos", label: "Reembolsos" },
  { href: "/legal/acuerdo-creador", label: "Acuerdo del creador" },
  { href: "/legal/aviso-legal", label: "Aviso legal" },
] as const;

export function SiteFooter() {
  return (
    <footer className="text-muted-foreground mt-auto border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm sm:px-6">
        <nav aria-label="Pie de página">
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  className="hover:text-foreground inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                  href={l.href}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p>
          Arca no está afiliada ni respaldada por Anthropic. Claude es una marca
          de Anthropic.
        </p>
      </div>
    </footer>
  );
}
