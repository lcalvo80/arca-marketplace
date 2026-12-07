import { serializeJsonLd } from "@/lib/seo/json-ld";

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Contenido escapado en serializeJsonLd: no puede cerrar la etiqueta.
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
