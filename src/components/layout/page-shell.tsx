import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Cabecera + contenido centrado + pie. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {/* Al menos una pantalla de alto: el pie empieza fuera de la vista y no
          salta mientras llega el contenido en streaming (CLS). */}
      <main className="mx-auto min-h-[calc(100dvh-4rem)] w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

export function PageSkeleton() {
  return (
    <div className="bg-muted h-64 animate-pulse rounded-3xl" aria-hidden />
  );
}
