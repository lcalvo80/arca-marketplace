import { ViewTransition, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Cabecera + contenido centrado + pie. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {/* Al menos una pantalla de alto: el pie empieza fuera de la vista y no
          salta mientras llega el contenido en streaming (CLS). */}
      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto min-h-[calc(100dvh-4rem)] w-full max-w-6xl flex-1 px-4 py-12 outline-none sm:px-6 sm:py-16"
      >
        {/* Al navegar, el contenido cambia con un fundido (View Transitions);
            cabecera y barras se quedan quietas. */}
        <ViewTransition>{children}</ViewTransition>
      </main>
      <SiteFooter />
    </>
  );
}

/** Hueco mientras llega una página: título, entradilla y contenido. */
export function PageSkeleton() {
  return (
    <div className="space-y-8" aria-hidden>
      <div className="space-y-3">
        <Skeleton className="h-10 w-64 max-w-full rounded-xl" />
        <Skeleton className="h-5 w-96 max-w-full rounded-lg" />
      </div>
      <Skeleton className="h-64 rounded-3xl" />
    </div>
  );
}
