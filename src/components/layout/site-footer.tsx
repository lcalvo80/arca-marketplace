import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="text-muted-foreground mt-auto border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Arca no está afiliada ni respaldada por Anthropic. Claude es una marca
          de Anthropic.
        </p>
        <nav aria-label="Pie de página" className="flex gap-4">
          <Link
            className="hover:text-foreground underline-offset-4 hover:underline"
            href="/press"
          >
            Prensa
          </Link>
        </nav>
      </div>
    </footer>
  );
}
