import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { CommandMenu } from "@/components/command-menu";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "./user-menu";

const NAV = [
  { href: "/explore", label: "navExplore" },
  { href: "/categories", label: "navCategories" },
  { href: "/how-it-works", label: "navHowItWorks" },
  { href: "/creators", label: "navSell" },
  { href: "/help", label: "navHelp" },
] as const;

export async function SiteHeader() {
  const t = await getTranslations("header");
  return (
    <>
      {/* U-08: con teclado, el primer paso de cada página es saltar el menú. */}
      <a
        href="#contenido"
        className="bg-background text-foreground sr-only z-50 rounded-full border text-sm font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-4 focus:py-3"
      >
        {t("skip")}
      </a>
      <header className="bg-background/80 sticky top-0 z-40 border-b backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="text-foreground -m-2 flex min-h-11 items-center rounded-full p-2"
            aria-label={t("home")}
          >
            <Logo title="" />
          </Link>
          {/* Menú principal de la V2.0 (CAT-01). En móvil, la barra inferior. */}
          <nav aria-label={t("navLabel")} className="hidden lg:block">
            <ul className="flex items-center gap-1 text-sm">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-muted-foreground hover:text-foreground hover:bg-muted inline-flex min-h-11 items-center rounded-full px-3 font-medium"
                  >
                    {t(item.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <CommandMenu />
            <LanguageSwitcher />
            <ThemeToggle />
            <Suspense fallback={<Skeleton className="size-11 rounded-full" />}>
              <UserMenu />
            </Suspense>
          </div>
        </div>
      </header>
    </>
  );
}
