import "server-only";
import { cache } from "react";
import { storageUrl } from "@/lib/catalog/storage";
import type { ArtifactSummary } from "@/lib/catalog/queries";
import { createClient } from "@/lib/supabase/server";

async function session() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  return id ? { supabase, id } : null;
}

export type FollowState = {
  signedIn: boolean;
  favorite: boolean;
  alert: boolean;
};

/** ¿Lo tiene en favoritos? ¿Pidió aviso de versiones? Lee cookies: dentro de <Suspense>. */
export const getFollowState = cache(
  async (artifactId: string): Promise<FollowState> => {
    const s = await session();
    if (!s) return { signedIn: false, favorite: false, alert: false };
    const [fav, alert] = await Promise.all([
      s.supabase
        .from("favorites")
        .select("artifact_id")
        .eq("artifact_id", artifactId)
        .eq("user_id", s.id)
        .maybeSingle(),
      s.supabase
        .from("version_alerts")
        .select("artifact_id")
        .eq("artifact_id", artifactId)
        .eq("user_id", s.id)
        .maybeSingle(),
    ]);
    return {
      signedIn: true,
      favorite: fav.data !== null,
      alert: alert.data !== null,
    };
  },
);

export type MyReview = { id: string; rating: number; body: string };

/** Valoración propia de un artefacto, si la hay. */
export async function getMyReview(
  artifactId: string,
): Promise<MyReview | null> {
  const s = await session();
  if (!s) return null;
  const { data } = await s.supabase
    .from("reviews")
    .select("id, rating, body")
    .eq("artifact_id", artifactId)
    .eq("buyer_id", s.id)
    .maybeSingle();
  return data
    ? { id: data.id, rating: data.rating, body: data.body ?? "" }
    : null;
}

/** Favoritos de la persona con sesión (solo los publicados), del más reciente al más antiguo. */
export async function getMyFavorites(): Promise<ArtifactSummary[]> {
  const s = await session();
  if (!s) return [];
  const { data, error } = await s.supabase
    .from("favorites")
    .select(
      `created_at, artifact:artifacts!inner (id, slug, title, tagline, price_cents, currency, license_type, cover_path,
       rating_avg, rating_count, sales_count, published_at, status,
       category:categories (slug, name_es),
       creator:profiles!artifacts_creator_id_fkey (username, display_name))`,
    )
    .eq("user_id", s.id)
    .eq("artifact.status", "approved")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error)
    throw new Error(`No se pudieron leer los favoritos: ${error.message}`);
  return data.map(({ artifact: a }) => ({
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
    creatorUsername: a.creator?.username ?? "",
    creatorName: a.creator?.display_name ?? a.creator?.username ?? "",
  }));
}
