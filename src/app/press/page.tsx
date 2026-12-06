import type { Metadata } from "next";
import { DownloadIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Kit de prensa",
  description:
    "Logos, descripciones y recursos de Arca para medios y colaboradores.",
};

const downloads = [
  {
    file: "logo-horizontal.svg",
    label: "Logo horizontal (SVG, para fondos oscuros)",
  },
  {
    file: "logo-mono-dark.svg",
    label: "Logo monocromo oscuro (SVG, para fondos claros)",
  },
  {
    file: "logo-mono-light.svg",
    label: "Logo monocromo claro (SVG, para fondos oscuros)",
  },
  { file: "logo-symbol.svg", label: "Símbolo (SVG)" },
  { file: "logo-horizontal-2048.png", label: "Logo horizontal (PNG, 2048 px)" },
  { file: "logo-symbol-2048.png", label: "Símbolo (PNG, 2048 px)" },
  { file: "avatar-400.png", label: "Avatar para redes (PNG, 400 px)" },
];

export default function PressPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-12 px-4 py-16 sm:px-6">
        <header className="space-y-4">
          <p className="text-muted-foreground font-mono text-sm tracking-widest uppercase">
            Prensa
          </p>
          <h1 className="text-5xl font-semibold">Kit de prensa</h1>
        </header>

        <section aria-labelledby="descripciones" className="space-y-4">
          <h2 id="descripciones" className="text-2xl font-semibold">
            Descripciones
          </h2>
          <div className="bg-card space-y-2 rounded-2xl border p-6">
            <p className="text-muted-foreground text-sm">Corta</p>
            <p className="text-lg">
              Arca es el marketplace de artefactos de IA listos para usar.
            </p>
          </div>
          <div className="bg-card space-y-2 rounded-2xl border p-6">
            <p className="text-muted-foreground text-sm">Larga</p>
            <p>
              Arca es un marketplace donde los creadores publican artefactos
              hechos con IA (apps, dashboards, herramientas y plantillas) y los
              profesionales los descubren, los prueban con una vista previa en
              vivo, los compran y los descargan al instante. Los creadores fijan
              su precio y cobran cada venta; Arca se ocupa del pago, la entrega
              y las actualizaciones.
            </p>
          </div>
        </section>

        <section aria-labelledby="logos" className="space-y-4">
          <h2 id="logos" className="text-2xl font-semibold">
            Logos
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
                  <span>{label}</span>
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
            Capturas
          </h2>
          <p className="text-muted-foreground">
            Las publicaremos aquí cuando el catálogo esté abierto. Mientras
            tanto, escríbenos y te las enviamos.
          </p>
        </section>

        <p className="text-muted-foreground text-sm">{siteConfig.disclaimer}</p>
      </main>
      <SiteFooter />
    </>
  );
}
