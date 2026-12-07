"use client";

import { StarIcon } from "lucide-react";
import { useActionState, useId, useState } from "react";
import {
  replyToReview,
  saveReview,
  type FormState,
} from "@/app/_actions/community";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { REVIEW_MAX } from "@/lib/community/schemas";
import { cn } from "@/lib/utils";

function Feedback({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={cn(
        "text-sm",
        state.error ? "text-destructive" : "text-muted-foreground",
      )}
    >
      {state.error ?? state.ok}
    </p>
  );
}

/** Estrellas como botones de radio: accesibles con teclado. */
function StarInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Tu puntuación</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label
            key={n}
            className="has-focus-visible:ring-ring flex size-11 cursor-pointer items-center justify-center rounded-md has-focus-visible:ring-2"
          >
            <input
              type="radio"
              name="rating"
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="sr-only"
              aria-label={`${n} de 5`}
              id={`${name}-${n}`}
            />
            <StarIcon
              aria-hidden
              strokeWidth={1.5}
              className={cn(
                "size-7",
                n <= value
                  ? "fill-warning text-warning"
                  : "text-muted-foreground/50",
              )}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function MyReviewForm({
  artifactId,
  slug,
  initial,
}: {
  artifactId: string;
  slug: string;
  initial: { rating: number; body: string } | null;
}) {
  const [state, action, pending] = useActionState(saveReview, null);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const id = useId();
  return (
    <form action={action} className="space-y-4 rounded-2xl border p-4">
      <h3 className="font-semibold">
        {initial ? "Tu valoración" : "¿Qué te ha parecido?"}
      </h3>
      <input type="hidden" name="artifactId" value={artifactId} />
      <input type="hidden" name="slug" value={slug} />
      <StarInput value={rating} onChange={setRating} />
      <div className="space-y-2">
        <Label htmlFor={`${id}-body`}>Comentario (opcional)</Label>
        <Textarea
          id={`${id}-body`}
          name="body"
          rows={3}
          maxLength={REVIEW_MAX}
          defaultValue={initial?.body}
          placeholder="Cuenta a otros compradores qué tal te ha ido."
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || rating === 0}>
          {initial ? "Guardar cambios" : "Publicar valoración"}
        </Button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function ReplyForm({
  reviewId,
  slug,
  initial,
}: {
  reviewId: string;
  slug: string;
  initial: string;
}) {
  const [state, action, pending] = useActionState(replyToReview, null);
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!open)
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {initial ? "Editar respuesta" : "Responder"}
      </Button>
    );
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="reviewId" value={reviewId} />
      <input type="hidden" name="slug" value={slug} />
      <Label htmlFor={`${id}-reply`}>Tu respuesta pública</Label>
      <Textarea
        id={`${id}-reply`}
        name="reply"
        rows={3}
        maxLength={REVIEW_MAX}
        defaultValue={initial}
        aria-describedby={`${id}-help`}
      />
      <p id={`${id}-help`} className="text-muted-foreground text-xs">
        Déjala vacía para quitarla.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={pending}>
          Publicar respuesta
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setOpen(false)}
        >
          Cancelar
        </Button>
        <Feedback state={state} />
      </div>
    </form>
  );
}
