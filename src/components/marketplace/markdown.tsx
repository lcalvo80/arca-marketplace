import { useTranslations } from "next-intl";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/**
 * Markdown escrito por creadores. Sin HTML incrustado (react-markdown lo ignora
 * por defecto) ni imágenes externas (podrían rastrear a quien las ve).
 * Los enlaces salen con nofollow/ugc y se abren fuera.
 */
export function CreatorMarkdown({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const tableLabel = useTranslations("artifact")("table");
  return (
    <div
      className={cn(
        "text-foreground/90 space-y-4 leading-relaxed",
        "[&_h2]:text-foreground [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold",
        "[&_h3]:text-foreground [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold",
        "[&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6",
        "[&_code]:bg-muted [&_code]:rounded [&_code]:px-1 [&_code]:font-mono [&_code]:text-sm",
        "[&_pre]:bg-muted [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:p-4",
        "[&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:italic",
        "[&_table]:w-full [&_table]:text-left [&_table]:text-sm",
        "[&_td]:border [&_td]:px-3 [&_td]:py-2 [&_td]:align-top",
        "[&_th]:bg-muted/50 [&_th]:border [&_th]:px-3 [&_th]:py-2 [&_th]:font-medium",
        "[&_a]:text-link [&_a]:underline [&_a]:underline-offset-4",
        className,
      )}
    >
      <Markdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        disallowedElements={["img"]}
        unwrapDisallowed
        components={{
          // Los títulos del creador nunca compiten con el h1 de la página.
          h1: ({ children }) => <h2>{children}</h2>,
          // Una tabla ancha se desplaza sola, también con teclado.
          table: ({ children }) => (
            <div
              role="region"
              tabIndex={0}
              aria-label={tableLabel}
              className="overflow-x-auto"
            >
              <table>{children}</table>
            </div>
          ),
          a: ({ href, children }) =>
            href && /^https?:\/\//.test(href) ? (
              <a
                href={href}
                target="_blank"
                rel="nofollow ugc noopener noreferrer"
              >
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
        }}
      >
        {children}
      </Markdown>
    </div>
  );
}
