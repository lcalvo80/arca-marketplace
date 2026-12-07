import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { requireUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Administración",
  robots: { index: false },
};

export default function AdminPage() {
  return (
    <PageShell>
      <h1 className="mb-8 text-4xl font-semibold">Administración</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Admin />
      </Suspense>
    </PageShell>
  );
}

async function Admin() {
  await requireUser("/admin", ["admin"]);
  return (
    <EmptyState
      title="En construcción"
      description="Moderación, reportes, creadores y comisiones."
    />
  );
}
