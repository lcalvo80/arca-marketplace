import "server-only";
import { livePreviewEnabled } from "@/lib/flags";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Currency } from "@/lib/format";
import { PAGE_SIZE, type CatalogFilters, type License } from "./filters";
import { storageUrl } from "./storage";

/**
 * Lecturas públicas del catálogo. Se guardan en caché unos minutos y se pueden
 * invalidar con la etiqueta CATALOG_TAG (p. ej. al aprobar un artefacto, Fase 4).
 * En Vercel la memoria no se conserva entre visitas: lo que se repite va con
 * «use cache: remote» (caché compartida). Las búsquedas, con demasiadas
 * combinaciones de filtros, siguen en memoria.
 * Si Supabase no está configurado devuelven vacío: la web se ve, sin datos.
 */
export const CATALOG_TAG = "catalog";

export type ArtifactSummary = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  priceCents: number;
  currency: Currency;
  license: License;
  coverUrl?: string;
  rating: number;
  ratingCount: number;
  salesCount: number;
  publishedAt: string | null;
  categorySlug: string | null;
  categoryName: string | null;
  creatorUsername: string;
  creatorName: string;
};

export type Category = {
  slug: string;
  /** Nombre en español. */
  name: string;
  nameEn: string;
  icon: string | null;
};

export type CreatorSummary = {
  username: string;
  name: string;
  avatarUrl?: string;
  bio: string | null;
  isFounding: boolean;
  artifactCount: number;
};

type SearchRow = {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  price_cents: number;
  currency: Currency;
  license_type: License;
  cover_path: string | null;
  rating_avg: number;
  rating_count: number;
  sales_count: number;
  published_at: string | null;
  category_slug: string | null;
  category_name: string | null;
  creator_username: string;
  creator_name: string;
  total_count: number;
};

function toSummary(row: SearchRow): ArtifactSummary {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline ?? "",
    priceCents: row.price_cents,
    currency: row.currency,
    license: row.license_type,
    coverUrl: storageUrl("artifact-media", row.cover_path),
    rating: Number(row.rating_avg),
    ratingCount: row.rating_count,
    salesCount: row.sales_count,
    publishedAt: row.published_at,
    categorySlug: row.category_slug,
    categoryName: row.category_name,
    creatorUsername: row.creator_username,
    creatorName: row.creator_name,
  };
}

type SearchArgs = {
  q?: string;
  category?: string | null;
  price?: CatalogFilters["price"];
  minRating?: number | null;
  license?: License | null;
  sort?: CatalogFilters["sort"];
  featuredOnly?: boolean;
  creator?: string | null;
  limit?: number;
  offset?: number;
};

async function runSearch(
  args: SearchArgs,
): Promise<{ items: ArtifactSummary[]; total: number }> {
  const supabase = createPublicClient();
  if (!supabase) return { items: [], total: 0 };
  const { data, error } = await supabase.rpc("search_artifacts", {
    // Los parámetros omitidos usan el valor por defecto de la función (null).
    q: args.q || undefined,
    category: args.category ?? undefined,
    price: args.price ?? "all",
    min_rating: args.minRating ?? undefined,
    license: args.license ?? undefined,
    sort: args.sort ?? "relevance",
    featured_only: args.featuredOnly ?? false,
    creator: args.creator ?? undefined,
    page_size: args.limit ?? PAGE_SIZE,
    page_offset: args.offset ?? 0,
  });
  if (error) throw new Error(`No se pudo leer el catálogo: ${error.message}`);
  const rows = (data ?? []) as SearchRow[];
  return {
    items: rows.map(toSummary),
    total: rows.length > 0 ? Number(rows[0].total_count) : 0,
  };
}

/** Página de resultados de /explore. */
export async function searchCatalog(filters: CatalogFilters) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return runSearch({
    q: filters.q,
    category: filters.category,
    price: filters.price,
    minRating: filters.minRating,
    license: filters.license,
    sort: filters.sort,
    limit: PAGE_SIZE,
    offset: (filters.page - 1) * PAGE_SIZE,
  });
}

/** Sugerencias rápidas para el buscador (⌘K). */
export async function quickSearch(q: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const { items } = await runSearch({ q: q.slice(0, 100), limit: 6 });
  return items;
}

/** Secciones de la portada. */
export async function getHomeSections() {
  "use cache: remote";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const [featured, latest, bestSellers] = await Promise.all([
    runSearch({ featuredOnly: true, limit: 6 }),
    runSearch({ sort: "new", limit: 6 }),
    runSearch({ sort: "popular", limit: 6 }),
  ]);
  return {
    featured: featured.items,
    latest: latest.items,
    bestSellers: bestSellers.items,
  };
}

export async function getCategories(): Promise<Category[]> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("categories")
    .select("slug, name_es, name_en, icon")
    .order("sort_order");
  if (error)
    throw new Error(`No se pudieron leer las categorías: ${error.message}`);
  return data.map((c) => ({
    slug: c.slug,
    name: c.name_es,
    nameEn: c.name_en,
    icon: c.icon,
  }));
}

export async function getFeaturedCreators(): Promise<CreatorSummary[]> {
  "use cache: remote";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("featured_creators", {
    max_count: 6,
  });
  if (error)
    throw new Error(`No se pudieron leer los creadores: ${error.message}`);
  return (data ?? []).map((c) => ({
    username: c.username,
    name: c.display_name,
    avatarUrl: c.avatar_url ?? undefined,
    bio: c.bio,
    isFounding: c.is_founding_creator,
    artifactCount: Number(c.artifact_count),
  }));
}

export type CompatibilityState = "tested" | "failed" | "untested" | "stale";

export type CompatibilityEntry = {
  client: string;
  plan: string;
  importMode: string;
  state: CompatibilityState;
  testedAt: string | null;
  notes: string | null;
};

export type ArtifactDetail = ArtifactSummary & {
  descriptionMd: string;
  requirementsMd: string;
  tags: string[];
  demoUrl?: string;
  claudeShareUrl: string | null;
  updatedAt: string;
  creator: CreatorSummary;
  media: { id: string; type: "image" | "video"; url: string; alt: string }[];
  versions: { version: string; changelogMd: string; createdAt: string }[];
  /** POR-02: estado por combinación de la versión actual (vacío si no hay combinaciones). */
  compatibility: CompatibilityEntry[];
};

export async function getArtifact(
  slug: string,
): Promise<ArtifactDetail | null> {
  "use cache: remote";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG, `artifact:${slug}`);
  const supabase = createPublicClient();
  if (!supabase || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const { data: a, error } = await supabase
    .from("artifacts")
    .select(
      `id, slug, title, tagline, description_md, requirements_md, tags, price_cents, currency,
       license_type, cover_path, demo_path, rating_avg, rating_count,
       sales_count, published_at, updated_at,
       category:categories (slug, name_es),
       creator:profiles!artifacts_creator_id_fkey (username, display_name, avatar_url, bio, is_founding_creator),
       media:artifact_media (id, type, path, alt, sort_order),
       versions:artifact_versions (id, version, changelog_md, created_at, is_current)`,
    )
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el artefacto: ${error.message}`);
  if (!a || !a.creator) return null;

  const creatorName = a.creator.display_name ?? a.creator.username;
  // La actual primero; después, de la más nueva a la más antigua.
  const versions = [...a.versions].sort(
    (x, y) =>
      Number(y.is_current) - Number(x.is_current) ||
      y.created_at.localeCompare(x.created_at),
  );
  const current = versions.find((v) => v.is_current);
  const [{ data: compat }, { data: shareLink }] = await Promise.all([
    current
      ? supabase.rpc("version_compatibility", { target: current.id })
      : { data: [] },
    // B-02: el de un producto de pago solo se ve en la biblioteca.
    a.price_cents === 0
      ? supabase.rpc("free_share_link", { target: a.id })
      : { data: null },
  ]);
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    tagline: a.tagline ?? "",
    priceCents: a.price_cents,
    currency: a.currency,
    license: a.license_type,
    coverUrl: storageUrl("artifact-media", a.cover_path),
    rating: Number(a.rating_avg),
    ratingCount: a.rating_count,
    salesCount: a.sales_count,
    publishedAt: a.published_at,
    categorySlug: a.category?.slug ?? null,
    categoryName: a.category?.name_es ?? null,
    creatorUsername: a.creator.username,
    creatorName,
    descriptionMd: a.description_md ?? "",
    requirementsMd: a.requirements_md ?? "",
    tags: a.tags,
    // SEC-02: sin demo en vivo, la URL del HTML ni siquiera llega a la página.
    demoUrl: livePreviewEnabled()
      ? storageUrl("artifact-demos", a.demo_path)
      : undefined,
    claudeShareUrl: shareLink,
    updatedAt: a.updated_at,
    creator: {
      username: a.creator.username,
      name: creatorName,
      avatarUrl: a.creator.avatar_url ?? undefined,
      bio: a.creator.bio,
      isFounding: a.creator.is_founding_creator,
      artifactCount: 0,
    },
    media: [...a.media]
      .sort((x, y) => x.sort_order - y.sort_order)
      .flatMap((m) => {
        const url = storageUrl("artifact-media", m.path);
        return url ? [{ id: m.id, type: m.type, url, alt: m.alt }] : [];
      }),
    versions: versions.map((v) => ({
      version: v.version,
      changelogMd: v.changelog_md ?? "",
      createdAt: v.created_at,
    })),
    compatibility: (compat ?? []).map((c) => ({
      client: c.client,
      plan: c.plan,
      importMode: c.import_mode,
      state: c.state as CompatibilityState,
      testedAt: c.tested_at,
      notes: c.notes,
    })),
  };
}

export async function getRelated(slug: string, category: string | null) {
  "use cache: remote";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const { items } = await runSearch({ category, sort: "popular", limit: 4 });
  return items.filter((i) => i.slug !== slug).slice(0, 3);
}

export type Review = {
  id: string;
  rating: number;
  body: string;
  createdAt: string;
  edited: boolean;
  authorName: string;
  reply: { body: string; createdAt: string } | null;
};

export async function getReviews(artifactId: string): Promise<Review[]> {
  "use cache: remote";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "id, rating, body, created_at, updated_at, creator_reply, creator_reply_at, author:profiles!reviews_buyer_id_fkey (username, display_name)",
    )
    .eq("artifact_id", artifactId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error)
    throw new Error(`No se pudieron leer las valoraciones: ${error.message}`);
  return data.map((r) => ({
    id: r.id,
    rating: r.rating,
    body: r.body ?? "",
    createdAt: r.created_at,
    edited: r.updated_at !== null,
    authorName: r.author?.display_name ?? r.author?.username ?? "Usuario",
    reply:
      r.creator_reply && r.creator_reply_at
        ? { body: r.creator_reply, createdAt: r.creator_reply_at }
        : null,
  }));
}

export type CreatorProfile = CreatorSummary & {
  website: string | null;
  socialLinks: Record<string, string>;
  creatorSince: string | null;
  artifacts: ArtifactSummary[];
};

export async function getCreator(
  username: string,
): Promise<CreatorProfile | null> {
  "use cache: remote";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG, `creator:${username}`);
  const supabase = createPublicClient();
  if (!supabase || !/^[a-z0-9_]{3,30}$/.test(username)) return null;
  const { data: p, error } = await supabase
    .from("profiles")
    .select(
      "username, display_name, avatar_url, bio, website, social_links, role, is_founding_creator, creator_since",
    )
    .eq("username", username)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el creador: ${error.message}`);
  if (!p || p.role === "buyer") return null;

  const { items } = await runSearch({
    creator: username,
    sort: "new",
    limit: 48,
  });
  // Un admin sin artefactos publicados no tiene perfil público de creador.
  if (p.role !== "creator" && items.length === 0) return null;
  const links =
    p.social_links &&
    typeof p.social_links === "object" &&
    !Array.isArray(p.social_links)
      ? Object.fromEntries(
          Object.entries(p.social_links).filter(
            (e): e is [string, string] =>
              typeof e[1] === "string" && /^https:\/\//.test(e[1]),
          ),
        )
      : {};
  return {
    username: p.username,
    name: p.display_name ?? p.username,
    avatarUrl: p.avatar_url ?? undefined,
    bio: p.bio,
    isFounding: p.is_founding_creator,
    artifactCount: items.length,
    website: p.website,
    socialLinks: links,
    creatorSince: p.creator_since,
    artifacts: items,
  };
}

/** Todos los artefactos y creadores públicos, para el sitemap. */
export async function getSitemapEntries() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const supabase = createPublicClient();
  if (!supabase) return { artifacts: [], creators: [] };
  const { data, error } = await supabase
    .from("artifacts")
    .select(
      "slug, updated_at, creator:profiles!artifacts_creator_id_fkey (username)",
    )
    .eq("status", "approved")
    .order("published_at", { ascending: false })
    .limit(5000);
  if (error) throw new Error(`No se pudo leer el sitemap: ${error.message}`);
  const creators = new Set(
    data.flatMap((a) => (a.creator ? [a.creator.username] : [])),
  );
  return {
    artifacts: data.map((a) => ({ slug: a.slug, updatedAt: a.updated_at })),
    creators: [...creators],
  };
}

/** Últimos artefactos publicados, para el feed de novedades. */
export async function getLatestArtifacts(
  limit = 20,
): Promise<ArtifactSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const { items } = await runSearch({ sort: "new", limit });
  return items;
}
