import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { requireUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Panel de creador",
  robots: { index: false },
};

export default function DashboardPage() {
  return (
    <PageShell>
      <h1 className="mb-8 text-4xl font-semibold">Panel de creador</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Dashboard />
      </Suspense>
    </PageShell>
  );
}

async function Dashboard() {
  await requireUser("/dashboard", ["creator", "admin"]);
  return (
    <EmptyState
      title="En construcción"
      description="Aquí verás tus artefactos, ventas e ingresos."
    />
  );
}
