import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { MobileNav, MobileNavSpacer } from "./mobile-nav";

const LINKS = [
  { href: "/categories", label: "categories" },
  { href: "/how-it-works", label: "howItWorks" },
  { href: "/help", label: "help" },
  { href: "/creators", label: "sell" },
  { href: "/waitlist", label: "waitlist" },
  { href: "/press", label: "press" },
  { href: "/legal/terminos", label: "terms" },
  { href: "/legal/privacidad", label: "privacy" },
  { href: "/legal/cookies", label: "cookies" },
  { href: "/legal/reembolsos", label: "refunds" },
  { href: "/legal/acuerdo-creador", label: "creatorAgreement" },
  { href: "/legal/aviso-legal", label: "legalNotice" },
] as const;

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const site = await getTranslations("site");
  return (
    <>
      <footer className="text-muted-foreground mt-auto border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm sm:px-6">
          <nav aria-label={t("nav")}>
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    className="hover:text-foreground inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                    href={l.href}
                  >
                    {t(l.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p>{site("disclaimer")}</p>
        </div>
      </footer>
      <MobileNavSpacer />
      {/* Lee la ruta actual: en las páginas con parámetros llega en streaming.
          Al ser fija, no desplaza nada cuando aparece. */}
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
    </>
  );
}
