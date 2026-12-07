"use client";

import { CheckIcon, LanguagesIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "@/i18n/navigation";
import { LOCALES, splitLocale, type Locale } from "@/lib/i18n/locale";

// Cada idioma se nombra en su propia lengua.
const NAMES: Record<Locale, string> = { es: "Español", en: "English" };

/** Selector de idioma: abre la misma página en el otro idioma, con sus filtros. */
export function LanguageSwitcher() {
  const t = useTranslations("language");
  const current = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(locale: Locale) {
    if (locale === current) return;
    // La ruta se lee al pulsar (no al pintar) para no impedir el prerenderizado.
    const { path } = splitLocale(window.location.pathname);
    startTransition(() => {
      router.replace(`${path}${window.location.search}`, { locale });
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("toggle")}
          aria-busy={pending}
        >
          <LanguagesIcon strokeWidth={1.5} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("label")}</DropdownMenuLabel>
        {LOCALES.map((locale) => (
          <DropdownMenuItem
            key={locale}
            lang={locale}
            aria-current={locale === current ? "true" : undefined}
            onSelect={() => choose(locale)}
          >
            <CheckIcon
              strokeWidth={1.5}
              className={locale === current ? "" : "invisible"}
              aria-hidden
            />
            {NAMES[locale]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
