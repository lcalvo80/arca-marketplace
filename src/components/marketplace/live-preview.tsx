import { ExternalLinkIcon, MonitorPlayIcon } from "lucide-react";
import { PREVIEW_SANDBOX } from "@/lib/preview/document";

/**
 * Vista previa en vivo, aislada. El documento lo sirve /preview/[slug] con una
 * cabecera CSP `sandbox`; aquí además el iframe lleva sandbox="allow-scripts"
 * (sin allow-same-origin) y ningún permiso del navegador.
 */
export function LivePreview({ slug, title }: { slug: string; title: string }) {
  const src = `/preview/${slug}`;
  return (
    <figure className="bg-card shadow-soft overflow-hidden rounded-2xl border">
      <div className="bg-muted/60 flex items-center justify-between gap-3 border-b px-4 py-2 text-sm">
        <span className="text-muted-foreground inline-flex items-center gap-2">
          <MonitorPlayIcon className="size-4" strokeWidth={1.5} aria-hidden />
          Vista previa en vivo
        </span>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="text-link inline-flex min-h-11 items-center gap-1 font-medium underline-offset-4 hover:underline"
        >
          Pantalla completa
          <ExternalLinkIcon className="size-3.5" aria-hidden />
          <span className="sr-only">(se abre en una pestaña nueva)</span>
        </a>
      </div>
      <iframe
        src={src}
        title={`Vista previa de ${title}`}
        sandbox={PREVIEW_SANDBOX}
        allow=""
        referrerPolicy="no-referrer"
        loading="lazy"
        className="block aspect-[16/10] w-full bg-white"
      />
      <figcaption className="text-muted-foreground border-t px-4 py-2 text-xs">
        Demo del creador, aislada del resto de Glivik: no puede ver tu cuenta ni
        conectarse a internet.
      </figcaption>
    </figure>
  );
}
