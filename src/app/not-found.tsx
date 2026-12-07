import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageShell>
      <h1 className="sr-only">Página no encontrada</h1>
      <EmptyState
        title="Aquí no hay nada"
        description="La página que buscas no existe o ya no está publicada."
        action={
          <Button asChild>
            <Link href="/explore">Explorar el catálogo</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
