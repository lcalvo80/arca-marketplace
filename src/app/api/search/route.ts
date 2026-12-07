import { NextResponse, type NextRequest } from "next/server";
import { quickSearch } from "@/lib/catalog/queries";

/** Sugerencias para el buscador ⌘K. Solo datos públicos del catálogo. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return NextResponse.json({ results: [] });
  const items = await quickSearch(q);
  return NextResponse.json(
    {
      results: items.map((a) => ({
        slug: a.slug,
        title: a.title,
        creatorName: a.creatorName,
        categoryName: a.categoryName,
      })),
    },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } },
  );
}
