import {
  DownloadIcon,
  EyeIcon,
  RefreshCwIcon,
  SparklesIcon,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/config/site";

const steps = [
  {
    icon: EyeIcon,
    title: "Pruébalo antes de comprar",
    text: "Cada artefacto tiene una vista previa en vivo. Sabes qué te llevas.",
  },
  {
    icon: DownloadIcon,
    title: "Descarga al instante",
    text: "Archivos, instrucciones y licencia en tu biblioteca, para siempre.",
  },
  {
    icon: RefreshCwIcon,
    title: "Actualizaciones incluidas",
    text: "Cuando el creador publica una versión nueva, te llega sin pagar otra vez.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="bg-hero-grain border-b">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-24 sm:px-6 sm:py-32">
            <Badge variant="outline" className="h-7 px-3">
              <Logo variant="symbol" className="size-3.5" title="" animated />{" "}
              En construcción
            </Badge>
            <h1 className="max-w-4xl text-5xl leading-[1.02] font-semibold sm:text-7xl">
              {siteConfig.tagline}
            </h1>
            <p className="text-muted-foreground max-w-xl text-lg sm:text-xl">
              Apps, dashboards y plantillas que otros ya construyeron con IA.
              Pruébalos antes de comprar.
            </p>
          </div>
        </section>

        <section
          id="como-funciona"
          aria-labelledby="como-funciona-title"
          className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6"
        >
          <h2
            id="como-funciona-title"
            className="mb-10 text-3xl font-semibold sm:text-4xl"
          >
            Cómo funciona
          </h2>
          <div className="grid gap-4 md:grid-cols-3 md:grid-rows-2">
            {steps.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="bg-card shadow-soft flex flex-col gap-3 rounded-2xl border p-6"
              >
                <Icon
                  className="text-link size-6"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <h3 className="text-xl font-semibold">{title}</h3>
                <p className="text-muted-foreground">{text}</p>
              </article>
            ))}
            <article className="bg-ink text-paper flex flex-col justify-between gap-6 rounded-2xl border p-8 md:col-span-3">
              <SparklesIcon
                className="text-signal size-7"
                strokeWidth={1.5}
                aria-hidden
              />
              <div className="space-y-2">
                <h3 className="text-3xl font-semibold sm:text-4xl">
                  {siteConfig.creatorTagline}
                </h3>
                <p className="text-paper/70 max-w-xl">
                  Publica lo que has creado con IA, fija tu precio y cobra cada
                  venta. Nosotros nos ocupamos del pago, la entrega y las
                  actualizaciones.
                </p>
              </div>
            </article>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
