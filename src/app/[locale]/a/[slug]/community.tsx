import { BellIcon, BellOffIcon, HeartIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import {
  deleteReview,
  toggleFavorite,
  toggleVersionAlert,
} from "@/app/_actions/community";
import { Button } from "@/components/ui/button";
import type { ArtifactDetail } from "@/lib/catalog/queries";
import { getFollowState, getMyReview } from "@/lib/community/queries";
import { getBuyState } from "@/lib/purchase/state";
import { cn } from "@/lib/utils";
import { MyReviewForm, ReplyForm } from "./review-forms";

type Target = Pick<
  ArtifactDetail,
  "id" | "slug" | "creatorUsername" | "priceCents"
>;

function buyState(a: Target) {
  return getBuyState(a.id, a.creatorUsername, a.priceCents);
}

/** Favorito y aviso de versiones nuevas. Lee cookies: dentro de <Suspense>. */
export async function FollowButtons({ artifact }: { artifact: Target }) {
  const [state, buy] = await Promise.all([
    getFollowState(artifact.id),
    buyState(artifact),
  ]);
  if (buy === "owner") return null;
  const t = await getTranslations("follow");
  return (
    <>
      <form action={toggleFavorite}>
        <input type="hidden" name="artifactId" value={artifact.id} />
        <input type="hidden" name="slug" value={artifact.slug} />
        <input type="hidden" name="on" value={state.favorite ? "0" : "1"} />
        <Button type="submit" variant="outline" aria-pressed={state.favorite}>
          <HeartIcon
            aria-hidden
            className={cn(
              state.favorite && "fill-destructive text-destructive",
            )}
          />
          {state.favorite ? t("inFavorites") : t("favorite")}
        </Button>
      </form>
      <form action={toggleVersionAlert}>
        <input type="hidden" name="artifactId" value={artifact.id} />
        <input type="hidden" name="slug" value={artifact.slug} />
        <input type="hidden" name="on" value={state.alert ? "0" : "1"} />
        <Button type="submit" variant="outline" aria-pressed={state.alert}>
          {state.alert ? <BellOffIcon aria-hidden /> : <BellIcon aria-hidden />}
          {state.alert ? t("stopAlerts") : t("alert")}
        </Button>
      </form>
    </>
  );
}

/** Formulario de valoración para quien ya tiene el artefacto. */
export async function MyReview({ artifact }: { artifact: Target }) {
  if ((await buyState(artifact)) !== "owned") return null;
  const mine = await getMyReview(artifact.id);
  const t = await getTranslations("follow");
  return (
    <div className="space-y-2">
      <MyReviewForm
        artifactId={artifact.id}
        slug={artifact.slug}
        initial={mine ? { rating: mine.rating, body: mine.body } : null}
      />
      {mine ? (
        <form action={deleteReview}>
          <input type="hidden" name="reviewId" value={mine.id} />
          <input type="hidden" name="slug" value={artifact.slug} />
          <Button type="submit" variant="ghost" size="sm">
            {t("deleteReview")}
          </Button>
        </form>
      ) : null}
    </div>
  );
}

/** Botón de respuesta, solo visible para el creador del artefacto. */
export async function CreatorReply({
  artifact,
  reviewId,
  reply,
}: {
  artifact: Target;
  reviewId: string;
  reply: string;
}) {
  if ((await buyState(artifact)) !== "owner") return null;
  return <ReplyForm reviewId={reviewId} slug={artifact.slug} initial={reply} />;
}
