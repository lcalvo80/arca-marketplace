import { z } from "@/lib/zod";
import { emailSchema } from "@/lib/auth/schemas";

export const waitlistSchema = z.object({
  email: emailSchema,
  role: z.enum(["buyer", "creator", "both"]).catch("both"),
});

export type WaitlistState =
  | { status: "idle" }
  | { status: "ok"; message: string }
  | { status: "error"; message: string };

export const WAITLIST_TAG = "waitlist";

const SOURCES = ["home", "waitlist", "creators"] as const;
export type WaitlistSource = (typeof SOURCES)[number];

/** Página desde la que se apunta (solo valores conocidos). */
export function waitlistSource(value: unknown): WaitlistSource {
  return SOURCES.find((s) => s === value) ?? "home";
}
