import type { Metadata } from "next";
import { AdminPage, Notice } from "@/components/admin/admin-page";
import {
  CATEGORY_ICON_NAMES,
  CategoryIcon,
} from "@/components/marketplace/category-icon";
import { SubmitButton } from "@/components/ui/submit-button";
import { listCategories } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/supabase/session";
import { deleteCategory } from "../actions";
import { CategoryForm } from "./category-form";

export const metadata: Metadata = {
  title: "Categorías",
  robots: { index: false },
};

export default function CategoriesPage({
  searchParams,
}: PageProps<"/[locale]/admin/categorias">) {
  return (
    <AdminPage
      title="Categorías"
      description="Las categorías del catálogo, en español e inglés. Se ordenan de menor a mayor número. Solo se puede borrar una categoría sin artefactos."
    >
      <Categories searchParams={searchParams} />
    </AdminPage>
  );
}

async function Categories({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/categorias">, "searchParams">) {
  await requireStaff("/admin/categorias", "admin");
  const [categories, params] = await Promise.all([
    listCategories(),
    searchParams,
  ]);
  const nextOrder =
    categories.reduce((max, c) => Math.max(max, c.sort_order), 0) + 1;
  return (
    <div className="space-y-8">
      {params.error ? (
        <Notice tone="error">
          No se puede borrar: la categoría tiene artefactos. Muévelos antes a
          otra.
        </Notice>
      ) : params.borrada ? (
        <Notice>Categoría borrada.</Notice>
      ) : params.creada ? (
        <Notice>Categoría creada.</Notice>
      ) : null}

      <ul className="divide-y rounded-2xl border">
        {categories.map((c) => (
          <li key={c.id} className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryIcon name={c.icon} className="text-link size-5" />
              <h2 className="font-medium">{c.name_es}</h2>
              <span className="text-muted-foreground text-sm">
                {c.artifact_count} artefacto(s)
              </span>
              {c.artifact_count === 0 ? (
                <form action={deleteCategory} className="ml-auto">
                  <input type="hidden" name="target" value={c.id} />
                  <SubmitButton size="sm" variant="ghost">
                    Borrar
                  </SubmitButton>
                </form>
              ) : null}
            </div>
            <CategoryForm
              icons={CATEGORY_ICON_NAMES}
              values={{
                id: c.id,
                slug: c.slug,
                nameEs: c.name_es,
                nameEn: c.name_en,
                icon: c.icon,
                sortOrder: c.sort_order,
              }}
            />
          </li>
        ))}
      </ul>

      <section className="space-y-3 rounded-2xl border p-4">
        <h2 className="font-medium">Nueva categoría</h2>
        <CategoryForm
          icons={CATEGORY_ICON_NAMES}
          values={{
            id: null,
            slug: "",
            nameEs: "",
            nameEn: "",
            icon: null,
            sortOrder: nextOrder,
          }}
        />
      </section>
    </div>
  );
}
