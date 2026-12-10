import { Link } from "@/i18n/navigation";
import Markdown from "react-markdown";

/** Markdown de los textos legales (escritos por Glivik): admite enlaces internos. */
export function LegalMarkdown({ children }: { children: string }) {
  return (
    <div className="text-foreground/90 [&_a]:text-link [&_code]:bg-muted [&_h2]:text-foreground space-y-4 leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_code]:rounded [&_code]:px-1 [&_code]:font-mono [&_code]:text-sm [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
      <Markdown
        skipHtml
        components={{
          a: ({ href, children }) =>
            href?.startsWith("/") ? (
              <Link href={href}>{children}</Link>
            ) : (
              <a href={href} rel="noopener noreferrer" target="_blank">
                {children}
              </a>
            ),
        }}
      >
        {children}
      </Markdown>
    </div>
  );
}
