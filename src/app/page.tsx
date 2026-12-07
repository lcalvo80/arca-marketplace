import {
  DownloadIcon,
  EyeIcon,
  RefreshCwIcon,
  SearchIcon,
  SparklesIcon,
} from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ArtifactGrid } from "@/components/marketplace/artifact-grid";
import { CategoryIcon } from "@/components/marketplace/category-icon";
import { CreatorCard } from "@/components/marketplace/creator-card";
import { EmptyState } from "@/components/marketplace/empty-state";
import { SectionHeader } from "@/components/marketplace/section-header";
import { WaitlistForm } from "@/components/marketplace/waitlist-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { siteConfig } from "@/config/site";
import { exploreHref } from "@/lib/catalog/filters";
import {
  getCategories,
  getFeaturedCreators,
  getHomeSections,
  type ArtifactSummary,
} from "@/lib/catalog/queries";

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

function ArtifactSection({
  id,
  title,
  description,
  href,
  items,
}: {
  id: string;
  title: string;
  description: string;
  href: string;
  items: ArtifactSummary[];
}) {
  if (items.length === 0) return null;
  return (
    <section
      aria-labelledby={id}
      className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6"
    >
      <SectionHeader
        id={id}
        title={title}
        description={description}
        href={href}
      />
      <ArtifactGrid items={items} />
    </section>
  );
}

export default async function Home() {
  const [sections, categories, creators] = await Promise.all([
    getHomeSections(),
    getCategories(),
    getFeaturedCreators(),
  ]);
  const catalogEmpty =
    sections.latest.length === 0 && sections.featured.length === 0;

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="bg-hero-grain border-b">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-20 sm:px-6 sm:py-28">
            <Badge variant="outline" className="h-7 px-3">
              <Logo variant="symbol" className="size-3.5" title="" animated />{" "}
              Acceso anticipado
            </Badge>
            <h1 className="max-w-4xl text-5xl leading-[1.02] font-semibold sm:text-7xl">
              {siteConfig.tagline}
            </h1>
            <p className="text-muted-foreground max-w-xl text-lg sm:text-xl">
              Apps, dashboards y plantillas que otros ya construyeron con IA.
              Pruébalos antes de comprar.
            </p>
            <Form
              action="/explore"
              role="search"
              className="flex w-full max-w-xl flex-col gap-3 sm:flex-row"
            >
              <label htmlFor="hero-search" className="sr-only">
                Buscar artefactos
              </label>
              <Input
                id="hero-search"
                name="q"
                type="search"
                placeholder="Prueba con «kanban», «presupuesto» o «quiz»"
                className="bg-background h-12 flex-1 text-base"
              />
              <Button type="submit" size="lg">
                <SearchIcon strokeWidth={1.5} aria-hidden />
                Buscar
              </Button>
            </Form>
          </div>
        </section>

        {categories.length > 0 ? (
          <section
            aria-labelledby="categorias-title"
            className="mx-auto w-full max-w-6xl px-4 pt-16 pb-4 sm:px-6"
          >
            <SectionHeader
              id="categorias-title"
              title="Explora por categoría"
              href="/explore"
              linkLabel="Ver el catálogo"
            />
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={exploreHref({ category: c.slug })}
                    className="bg-card shadow-soft hover:shadow-lift ease-out-soft flex h-full min-h-24 flex-col justify-between gap-3 rounded-2xl border p-4 transition duration-300 motion-safe:hover:-translate-y-0.5"
                  >
                    <CategoryIcon name={c.icon} className="text-link size-6" />
                    <span className="font-medium">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {catalogEmpty ? (
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
            <EmptyState
              title="El catálogo abre muy pronto"
              description="Estamos revisando los primeros artefactos. Apúntate abajo y te avisamos."
            />
          </div>
        ) : null}

        <ArtifactSection
          id="destacados-title"
          title="Destacados"
          description="Elegidos por el equipo de Arca."
          href={exploreHref({ sort: "relevance" })}
          items={sections.featured}
        />
        <ArtifactSection
          id="nuevos-title"
          title="Nuevos"
          description="Lo último que han publicado los creadores."
          href={exploreHref({ sort: "new" })}
          items={sections.latest}
        />
        <ArtifactSection
          id="mas-vendidos-title"
          title="Más vendidos"
          description="Lo que más se está llevando la gente."
          href={exploreHref({ sort: "popular" })}
          items={sections.bestSellers}
        />

        {creators.length > 0 ? (
          <section
            aria-labelledby="creadores-title"
            className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6"
          >
            <SectionHeader
              id="creadores-title"
              title="Creadores destacados"
              description="Personas que construyen con IA y lo comparten."
            />
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {creators.map((c) => (
                <li key={c.username}>
                  <CreatorCard creator={c} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section
          id="como-funciona"
          aria-labelledby="como-funciona-title"
          className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
        >
          <h2
            id="como-funciona-title"
            className="mb-10 text-3xl font-semibold sm:text-4xl"
          >
            Cómo funciona
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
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
          </div>
        </section>

        <section
          aria-labelledby="creadores-cta-title"
          className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6"
        >
          <div className="bg-ink text-paper grid gap-10 rounded-3xl p-8 sm:p-12 lg:grid-cols-2">
            <div className="space-y-4">
              <SparklesIcon
                className="text-signal size-7"
                strokeWidth={1.5}
                aria-hidden
              />
              <h2
                id="creadores-cta-title"
                className="text-3xl font-semibold sm:text-4xl"
              >
                {siteConfig.creatorTagline}
              </h2>
              <p className="text-paper/70 max-w-xl">
                Publica lo que has creado con IA, fija tu precio y cobra cada
                venta. Nosotros nos ocupamos del pago, la entrega y las
                actualizaciones.
              </p>
              <Button asChild variant="signal" size="lg">
                <Link href="/onboarding/creador">Empieza a vender</Link>
              </Button>
            </div>
            <div className="space-y-4">
              <h3 className="text-xl font-semibold">
                ¿Aún no es el momento? Te avisamos.
              </h3>
              <p className="text-paper/70">
                Únete a la lista de espera y recibe un aviso cuando abramos al
                público. Sin spam.
              </p>
              <WaitlistForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
