import { z } from "@/lib/zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(
    z
      .email({ error: "Escribe un email válido." })
      .max(254, { error: "El email es demasiado largo." }),
  );

export const providerSchema = z.enum(["google", "github"]);
export type OAuthProvider = z.infer<typeof providerSchema>;

export type LoginFormState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string };
