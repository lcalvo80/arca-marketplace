import { z } from "zod";
import { emailSchema } from "@/lib/auth/schemas";

export const waitlistSchema = z.object({
  email: emailSchema,
  role: z.enum(["buyer", "creator", "both"]).catch("both"),
});

export type WaitlistState =
  | { status: "idle" }
  | { status: "ok"; message: string }
  | { status: "error"; message: string };
