import type { Metadata } from "next";
import { CheckIcon, DownloadIcon, SparklesIcon, XIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ArtifactCard } from "@/components/marketplace/artifact-card";
import { EmptyState } from "@/components/marketplace/empty-state";
import { PriceTag } from "@/components/marketplace/price-tag";
import { RatingStars } from "@/components/marketplace/rating-stars";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { contrastRatio, palette, stone, themes } from "@/lib/brand";
import { socialFormats } from "@/lib/og/social-formats";
import { InteractiveDemos } from "./_components/interactive-demos";

export const metadata: Metadata = {
  title: "Manual de marca",
  description: "Logo, colores, tipografías y componentes de Glivik.",
  robots: { index: false, follow: false },
};

const brandColors = [
  {
    name: "ink",
    hex: palette.ink,
    use: "Fondo oscuro principal y texto en claro",
  },
  { name: "paper", hex: palette.paper, use: "Fondo claro y texto en oscuro" },
  {
    name: "signal",
    hex: palette.signal,
    use: "Acento: CTA, piezas del logo, highlights. Con moderación",
  },
  {
    name: "lagoon",
    hex: palette.lagoon,
    use: "Secundario: badges, gráficos, enlaces en claro",
  },
];

const stateColors = [
  { name: "success", hex: palette.success },
  { name: "warning", hex: palette.warning },
  { name: "danger", hex: palette.danger },
  { name: "info", hex: palette.info },
];

function ratio(a: string, b: string) {
  return contrastRatio(a, b).toFixed(1).replace(".", ",");
}

function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24 space-y-6 border-t py-12"
    >
      <div className="max-w-2xl space-y-2">
        <h2 id={`${id}-title`} className="text-3xl font-semibold">
          {title}
        </h2>
        {intro ? <p className="text-muted-foreground">{intro}</p> : null}
      </div>
      {children}
    </section>
  );
}

const sampleArtifact = {
  href: "/brand#componentes",
  title: "Panel de finanzas personales",
  tagline:
    "Importa tu extracto, categoriza gastos y ve en qué se te va el mes. Todo en tu navegador.",
  category: "Finanzas",
  creatorName: "Marta Ruiz",
  priceCents: 1900,
  rating: 4.6,
  ratingCount: 128,
};

export default function BrandPage() {
  return (
    <>
      <SiteHeader />
      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl px-4 pb-16 outline-none sm:px-6"
      >
        <header className="space-y-4 py-16">
          <p className="text-muted-foreground font-mono text-sm tracking-widest uppercase">
            Manual de marca
          </p>
          <h1 className="text-5xl font-semibold sm:text-6xl">
            Así se ve y suena Glivik.
          </h1>
          <p className="text-muted-foreground max-w-2xl text-lg">
            Logo, colores, tipografías, tono y componentes. Esta página usa el
            código real: si algo cambia aquí, cambia en todo el producto.
          </p>
          <nav aria-label="Secciones" className="flex flex-wrap gap-2 pt-2">
            {[
              ["logo", "Logo"],
              ["color", "Color"],
              ["tipografia", "Tipografía"],
              ["voz", "Tono de voz"],
              ["componentes", "Componentes"],
              ["redes", "Redes"],
            ].map(([id, label]) => (
              <Button key={id} variant="outline" size="sm" asChild>
                <a href={`#${id}`}>{label}</a>
              </Button>
            ))}
          </nav>
        </header>

        <Section
          id="logo"
          title="Logo"
          intro="Tres piezas apiladas que encajan, como los bloques con los que se construye una herramienta, y «GLIVIK» en mayúsculas de trazo grueso. Funciona desde 16 px."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="bg-ink text-paper flex h-48 items-center justify-center rounded-2xl border">
              <Logo className="h-12" surface="dark" />
            </div>
            <div className="bg-paper text-ink flex h-48 items-center justify-center rounded-2xl border">
              <Logo className="h-12" mono />
            </div>
            <div className="bg-ink text-paper flex h-32 items-center justify-center gap-6 rounded-2xl border">
              <Logo
                variant="symbol"
                className="size-16"
                surface="dark"
                animated
              />
              <Logo variant="symbol" className="size-8" surface="dark" />
              <Logo variant="symbol" className="size-4" surface="dark" />
            </div>
            <div className="flex flex-col justify-center gap-2 rounded-2xl border p-6 text-sm">
              <p className="font-medium">Descargas</p>
              <ul className="text-link grid grid-cols-2 gap-1">
                {[
                  "logo-horizontal.svg",
                  "logo-symbol.svg",
                  "logo-mono-dark.svg",
                  "logo-mono-light.svg",
                  "logo-horizontal-2048.png",
                  "logo-symbol-2048.png",
                ].map((file) => (
                  <li key={file}>
                    <a
                      className="inline-flex min-h-8 items-center gap-1 underline-offset-4 hover:underline"
                      href={`/brand/${file}`}
                      download
                    >
                      <DownloadIcon
                        className="size-3.5"
                        strokeWidth={1.5}
                        aria-hidden
                      />{" "}
                      {file}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
            <li>
              Área de respeto: deja libre alrededor del logo al menos la altura
              de una pieza.
            </li>
            <li>
              Sobre fondos claros las piezas van en lagoon o en monocromo
              oscuro; las piezas lima solo sobre ink.
            </li>
            <li>
              No lo deformes, no lo rotes, no le añadas sombras ni lo combines
              con logos de terceros.
            </li>
          </ul>
        </Section>

        <Section
          id="color"
          title="Color"
          intro="Fondos sobrios, un acento lima que se usa poco y un verde laguna para lo secundario. Todas las combinaciones de texto pasan WCAG 2.2 AA (4,5:1)."
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {brandColors.map((c) => (
              <div key={c.name} className="overflow-hidden rounded-2xl border">
                <div className="h-24" style={{ background: c.hex }} />
                <div className="space-y-1 p-4 text-sm">
                  <p className="font-mono font-medium">
                    {c.name} · {c.hex}
                  </p>
                  <p className="text-muted-foreground">{c.use}</p>
                  <p className="text-muted-foreground font-mono text-xs">
                    vs ink {ratio(c.hex, palette.ink)} · vs paper{" "}
                    {ratio(c.hex, palette.paper)}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div
            className="flex overflow-hidden rounded-2xl border"
            aria-label="Escala stone"
          >
            {Object.entries(stone).map(([step, hex]) => (
              <div
                key={step}
                className="flex h-20 flex-1 items-end p-2"
                style={{ background: hex }}
              >
                <span
                  className="font-mono text-[0.65rem]"
                  style={{
                    color: Number(step) >= 500 ? palette.paper : palette.ink,
                  }}
                >
                  {step}
                </span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            {stateColors.map((c) => (
              <span
                key={c.name}
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-sm"
              >
                <span
                  className="size-3 rounded-full"
                  style={{ background: c.hex }}
                  aria-hidden
                />
                {c.name} {c.hex}
              </span>
            ))}
          </div>
          <div className="bg-card rounded-2xl border p-4 text-sm">
            <p className="font-medium">Regla de oro</p>
            <p className="text-muted-foreground">
              El lima <span className="font-mono">signal</span> nunca va como
              texto sobre fondo claro ({ratio(palette.signal, palette.paper)}:1,
              no pasa). Sobre ink sí ({ratio(palette.signal, palette.ink)}:1).
              En modo claro, los enlaces usan lagoon (
              {ratio(themes.light.link, themes.light.background)}:1).
            </p>
          </div>
        </Section>

        <Section
          id="tipografia"
          title="Tipografía"
          intro="Una sola familia, Inter: titulares en Semibold o Bold con tracking ajustado, texto en Regular y números en mono."
        >
          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardDescription>
                  Titulares · Inter Semibold y Bold
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="font-heading text-4xl font-semibold tracking-tight">
                  Construye una vez.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Texto e interfaz · Inter</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-lg">
                  Pruébalo antes de comprar. Descarga al instante y recibe las
                  actualizaciones.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Código y precios · Geist Mono</CardDescription>
              </CardHeader>
              <CardContent className="space-y-1 font-mono">
                <p className="text-2xl">49 € · v1.2.0</p>
                <p className="text-muted-foreground text-sm">npm run dev</p>
              </CardContent>
            </Card>
          </div>
          <div className="space-y-3">
            <p className="font-heading text-6xl font-semibold tracking-tight">
              Display 60
            </p>
            <p className="font-heading text-4xl font-semibold tracking-tight">
              Titular 36
            </p>
            <p className="font-heading text-2xl font-semibold">Subtítulo 24</p>
            <p className="text-base">
              Cuerpo 16 — frases cortas, verbos de acción, cero humo.
            </p>
            <p className="text-muted-foreground text-sm">
              Secundario 14 — metadatos y ayudas.
            </p>
          </div>
        </Section>

        <Section
          id="voz"
          title="Tono de voz"
          intro="Experto pero cercano. Claro y directo. Optimista con los pies en el suelo."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckIcon
                    className="text-success size-5"
                    strokeWidth={2}
                    aria-hidden
                  />{" "}
                  Así sí
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p>«Pruébalo antes de comprar.»</p>
                <p>«Lo revisamos en menos de un día.»</p>
                <p>«Este artefacto necesita el plan Pro de Claude.»</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <XIcon
                    className="text-destructive size-5"
                    strokeWidth={2}
                    aria-hidden
                  />{" "}
                  Así no
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground space-y-2">
                <p>«Revoluciona tu productividad con IA de vanguardia.»</p>
                <p>«La solución definitiva y disruptiva.»</p>
                <p>«¡¡Oferta increíble!!»</p>
              </CardContent>
            </Card>
          </div>
        </Section>

        <Section
          id="componentes"
          title="Componentes"
          intro="Base de shadcn/ui y Radix con la marca aplicada. Accesibles con teclado y lector de pantalla."
        >
          <div className="space-y-8">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="signal">
                <SparklesIcon strokeWidth={1.5} /> Hazte creador
              </Button>
              <Button>Comprar</Button>
              <Button variant="secondary">Vista previa</Button>
              <Button variant="outline">Guardar</Button>
              <Button variant="ghost">Cancelar</Button>
              <Button variant="destructive">Eliminar</Button>
              <Button variant="link">Ver licencia</Button>
              <Button disabled>No disponible</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Nuevo</Badge>
              <Badge variant="secondary">Finanzas</Badge>
              <Badge variant="outline">Licencia comercial</Badge>
              <Badge variant="destructive">Rechazado</Badge>
            </div>
            <div className="grid max-w-md gap-2">
              <Label htmlFor="demo-email">Email</Label>
              <Input
                id="demo-email"
                type="email"
                placeholder="tu@email.com"
                autoComplete="email"
              />
            </div>
            <InteractiveDemos />
            <Tabs defaultValue="descripcion" className="max-w-xl">
              <TabsList>
                <TabsTrigger value="descripcion">Descripción</TabsTrigger>
                <TabsTrigger value="requisitos">Requisitos</TabsTrigger>
                <TabsTrigger value="cambios">Cambios</TabsTrigger>
              </TabsList>
              <TabsContent
                value="descripcion"
                className="text-muted-foreground pt-3 text-sm"
              >
                Un panel que convierte tu extracto bancario en gráficos claros.
              </TabsContent>
              <TabsContent
                value="requisitos"
                className="text-muted-foreground pt-3 text-sm"
              >
                Funciona en cualquier navegador moderno. No necesita cuenta.
              </TabsContent>
              <TabsContent
                value="cambios"
                className="text-muted-foreground pt-3 text-sm"
              >
                v1.2.0 — Exportación a CSV.
              </TabsContent>
            </Tabs>
            <div className="flex flex-wrap items-center gap-6">
              <PriceTag amountCents={4900} size="lg" />
              <PriceTag amountCents={1299} />
              <PriceTag amountCents={0} />
              <RatingStars rating={4.6} count={128} />
              <Avatar>
                <AvatarFallback>MR</AvatarFallback>
              </Avatar>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              <ArtifactCard data={sampleArtifact} />
              <ArtifactCard
                data={{
                  ...sampleArtifact,
                  title: "Generador de propuestas",
                  tagline:
                    "Plantilla para preparar propuestas comerciales en minutos.",
                  category: "Ventas",
                  creatorName: "Íñigo Pérez",
                  priceCents: 0,
                  rating: 4.1,
                  ratingCount: 37,
                }}
              />
              <div
                className="flex flex-col gap-3 rounded-2xl border p-4"
                role="status"
                aria-label="Cargando artefacto"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-xl" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
            <EmptyState
              title="Todavía no tienes artefactos"
              description="Cuando compres o consigas uno gratis, aparecerá aquí con su descarga y sus instrucciones."
              action={<Button>Explorar el catálogo</Button>}
            />
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious href="#componentes" />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLink href="#componentes" isActive>
                    1
                  </PaginationLink>
                </PaginationItem>
                <PaginationItem>
                  <PaginationLink href="#componentes">2</PaginationLink>
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext href="#componentes" />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </Section>

        <Section
          id="redes"
          title="Plantillas para redes"
          intro="Se generan al vuelo con la marca. Admiten ?title=…&subtitle=… para personalizarlas; descárgalas como PNG."
        >
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(socialFormats).map(([key, f]) => (
              <li key={key}>
                <a
                  href={`/brand/social/${key}`}
                  className="hover:bg-muted flex min-h-11 items-center justify-between rounded-xl border px-4 py-3 text-sm"
                >
                  <span>{f.label}</span>
                  <span className="text-muted-foreground font-mono">
                    {f.width}×{f.height}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}
