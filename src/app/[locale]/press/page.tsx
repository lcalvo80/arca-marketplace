import { toLocale } from "@/lib/i18n/locale";
import type { Metadata } from "next";
import { DownloadIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { localizedAlternates } from "@/lib/i18n/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/press">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "press",
  });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localizedAlternates(locale, "/press"),
  };
}

const downloads = [
  { file: "logo-horizontal.svg", label: "logoHorizontal" },
  { file: "logo-mono-dark.svg", label: "logoMonoDark" },
  { file: "logo-mono-light.svg", label: "logoMonoLight" },
  { file: "logo-symbol.svg", label: "symbol" },
  { file: "logo-horizontal-2048.png", label: "logoPng" },
  { file: "logo-symbol-2048.png", label: "symbolPng" },
  { file: "avatar-400.png", label: "avatar" },
] as const;

export default async function PressPage() {
  const t = await getTranslations("press");
  const site = await getTranslations("site");
  return (
    <>
      <SiteHeader />
      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 space-y-12 px-4 py-16 outline-none sm:px-6"
      >
        <header className="space-y-4">
          <p className="text-muted-foreground font-mono text-sm tracking-widest uppercase">
            {t("eyebrow")}
          </p>
          <h1 className="text-5xl font-semibold">{t("title")}</h1>
        </header>

        <section aria-labelledby="descripciones" className="space-y-4">
          <h2 id="descripciones" className="text-2xl font-semibold">
            {t("descriptions")}
          </h2>
          <div className="bg-card space-y-2 rounded-2xl border p-6">
            <p className="text-muted-foreground text-sm">{t("short")}</p>
            <p className="text-lg">{t("shortText")}</p>
          </div>
          <div className="bg-card space-y-2 rounded-2xl border p-6">
            <p className="text-muted-foreground text-sm">{t("long")}</p>
            <p>{t("longText")}</p>
          </div>
        </section>

        <section aria-labelledby="logos" className="space-y-4">
          <h2 id="logos" className="text-2xl font-semibold">
            {t("logos")}
          </h2>
          <div className="bg-ink text-paper flex h-40 items-center justify-center rounded-2xl border">
            <Logo className="h-12" surface="dark" />
          </div>
          <ul className="divide-y rounded-2xl border">
            {downloads.map(({ file, label }) => (
              <li key={file}>
                <a
                  href={`/brand/${file}`}
                  download
                  className="hover:bg-muted flex min-h-12 items-center justify-between gap-4 px-4 py-3 text-sm"
                >
                  <span>{t(label)}</span>
                  <DownloadIcon
                    className="text-muted-foreground size-4 shrink-0"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="capturas" className="space-y-2">
          <h2 id="capturas" className="text-2xl font-semibold">
            {t("screenshots")}
          </h2>
          <p className="text-muted-foreground">{t("screenshotsText")}</p>
        </section>

        <p className="text-muted-foreground text-sm">{site("disclaimer")}</p>
      </main>
      <SiteFooter />
    </>
  );
}
