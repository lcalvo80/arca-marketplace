import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { CommandMenu } from "@/components/command-menu";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "./user-menu";

export async function SiteHeader() {
  const t = await getTranslations("header");
  return (
    <header className="bg-background/80 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="text-foreground -m-2 flex min-h-11 items-center rounded-full p-2"
          aria-label={t("home")}
        >
          <Logo title="" />
        </Link>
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
  );
}
