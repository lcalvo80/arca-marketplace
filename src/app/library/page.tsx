import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { requireUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Mi biblioteca",
  robots: { index: false },
};

export default function LibraryPage() {
  return (
    <PageShell>
      <h1 className="mb-8 text-4xl font-semibold">Mi biblioteca</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Library />
      </Suspense>
    </PageShell>
  );
}

async function Library() {
  await requireUser("/library");
  return (
    <EmptyState
      title="En construcción"
      description="Aquí aparecerán los artefactos que consigas o compres."
    />
  );
}
