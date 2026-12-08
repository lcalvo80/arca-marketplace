import { useTranslations } from "next-intl";
import Image from "next/image";

type Media = { id: string; type: "image" | "video"; url: string; alt: string };

/**
 * Galería de la ficha (CAT-04): capturas y vídeos del producto. Es la demo del
 * MVP: el HTML del creador no se ejecuta en la ficha (SEC-02, ADR 0008).
 */
export function ProductGallery({
  media,
  title,
}: {
  media: Media[];
  title: string;
}) {
  const t = useTranslations("artifact");
  if (media.length === 0) return null;
  return (
    <section aria-labelledby="galeria-title" className="space-y-4">
      <h2 id="galeria-title" className="text-2xl font-semibold">
        {t("screenshots")}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {media.map((m) => (
          <li
            key={m.id}
            className="bg-muted relative aspect-[16/10] overflow-hidden rounded-xl border"
          >
            {m.type === "video" ? (
              // Sin reproducción automática ni sonido: el vídeo lo inicia quien mira.
              <video
                src={m.url}
                controls
                muted
                playsInline
                preload="metadata"
                aria-label={m.alt || t("videoOf", { title })}
                className="absolute inset-0 size-full object-cover"
              />
            ) : (
              <Image
                src={m.url}
                alt={m.alt || t("screenshotOf", { title })}
                fill
                sizes="(min-width: 640px) 33vw, 100vw"
                className="object-cover"
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
