import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { ArtifactGrid } from "@/components/marketplace/artifact-grid";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";
import { getMyFavorites } from "@/lib/community/queries";
import { requireUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Mis favoritos",
  robots: { index: false },
};

export default function FavoritesPage() {
  return (
    <PageShell>
      <h1 className="mb-8 text-4xl font-semibold">Mis favoritos</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Favorites />
      </Suspense>
    </PageShell>
  );
}

async function Favorites() {
  await requireUser("/favoritos");
  const items = await getMyFavorites();
  if (items.length === 0)
    return (
      <EmptyState
        title="Aún no tienes favoritos"
        description="Pulsa «Favorito» en cualquier artefacto para guardarlo aquí."
        action={
          <Button asChild>
            <Link href="/explore">Explorar artefactos</Link>
          </Button>
        }
      />
    );
  return <ArtifactGrid items={items} />;
}
