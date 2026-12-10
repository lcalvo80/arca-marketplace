import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { signInTemplate } from "./messages";

/*
 * Plantillas de acceso que envía Supabase Auth, generadas con React Email.
 * Para regenerarlas: `pnpm email:templates`. Esta prueba falla si las del
 * repositorio no coinciden con las plantillas actuales.
 */

const DIR = join(process.cwd(), "supabase", "templates");
const FILES = [
  { file: "magic-link.html", firstTime: false },
  { file: "confirmation.html", firstTime: true },
] as const;

describe("plantillas de Supabase Auth", () => {
  for (const { file, firstTime } of FILES) {
    it(`${file} está al día`, async () => {
      const { html } = await signInTemplate(firstTime);
      expect(html).toContain(
        'href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=email"',
      );
      const path = join(DIR, file);
      if (process.env.UPDATE_TEMPLATES === "1" || !existsSync(path))
        writeFileSync(path, `${html}\n`);
      expect(readFileSync(path, "utf8")).toBe(`${html}\n`);
    });
  }
});
