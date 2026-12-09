import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { setFeatured } from "@/app/[locale]/admin/actions";
import { AdminPage, Notice } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";
import { getPublished } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Destacados",
  robots: { index: false },
};

export default function FeaturedPage({
  searchParams,
}: PageProps<"/[locale]/admin/destacados">) {
  return (
    <AdminPage
      title="Destacados"
      description="Los artefactos destacados salen primero en la portada."
    >
      <Featured searchParams={searchParams} />
    </AdminPage>
  );
}

async function Featured({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/destacados">, "searchParams">) {
  await requireStaff("/admin/destacados", "admin");
  const { error } = await searchParams;
  const items = await getPublished();
  return (
    <div className="space-y-6">
      {error ? <Notice tone="error">No se ha podido cambiar.</Notice> : null}
      {items.length === 0 ? (
        <EmptyState
          title="No hay artefactos publicados"
          description="Aparecerán aquí cuando apruebes alguno."
        />
      ) : (
        <ul className="divide-y rounded-2xl border">
          {items.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <Link
                  href={`/a/${a.slug}`}
                  className="font-medium hover:underline"
                >
                  {a.title}
                </Link>
                <p className="text-muted-foreground text-sm">
                  {a.salesCount} ventas{a.featured ? " · destacado" : ""}
                </p>
              </div>
              <form action={setFeatured}>
                <input type="hidden" name="target" value={a.id} />
                <input type="hidden" name="value" value={String(!a.featured)} />
                <Button
                  type="submit"
                  size="sm"
                  variant={a.featured ? "secondary" : "outline"}
                  aria-pressed={a.featured}
                >
                  {a.featured ? "Quitar" : "Destacar"}
                  <span className="sr-only"> {a.title}</span>
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
