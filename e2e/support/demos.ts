import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser } from "@playwright/test";
import Stripe from "stripe";
import { assemblePackage } from "../../src/lib/package/assemble";
import { createZip } from "../../src/lib/package/zip-writer";
import { readZipEntries, readZipEntry } from "../../src/lib/upload/zip";
import { admin, PASSWORD } from "./supabase";

/*
 * Ayudas del catálogo piloto (V13, escenarios E01–E10 del documento de demos).
 * Trabajan con los paquetes reales de demos/<slug>/paquete, no con plantillas.
 */

export type DemoSlug =
  | "project-control-studio"
  | "automation-roi-lab"
  | "csv-insight-studio"
  | "trip-planner-studio"
  | "quiz-studio";

/**
 * Ficha de cada demo: nombre, precio de referencia del documento (no aprobado)
 * y la categoría V2 más cercana a la del documento («Datos y utilidades» →
 * utilidades; «Viajes y planificación» → productividad).
 */
export const DEMOS: Record<
  DemoSlug,
  { id: string; title: string; priceCents: number; category: string }
> = {
  "project-control-studio": {
    id: "D01",
    title: "Project Control Studio",
    priceCents: 2900,
    category: "productividad",
  },
  "automation-roi-lab": {
    id: "D02",
    title: "Automation ROI Lab",
    priceCents: 1900,
    category: "automatizacion",
  },
  "csv-insight-studio": {
    id: "D03",
    title: "CSV Insight Studio",
    priceCents: 1900,
    category: "utilidades",
  },
  "trip-planner-studio": {
    id: "D04",
    title: "Trip Planner Studio",
    priceCents: 900,
    category: "productividad",
  },
  "quiz-studio": {
    id: "D05",
    title: "Quiz Studio",
    priceCents: 0,
    category: "educacion",
  },
};

const ROOT = process.cwd();

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

export type ZipFile = { name: string; data: Uint8Array };

/** Archivos del paquete tal como están en el repositorio. */
export function demoFiles(slug: DemoSlug): ZipFile[] {
  const dir = join(ROOT, "demos", slug, "paquete");
  return walk(dir).map((p) => ({
    name: relative(dir, p).split("\\").join("/"),
    data: new Uint8Array(readFileSync(p)),
  }));
}

/** ZIP del paquete, como lo subiría el creador. */
export function demoZip(
  slug: DemoSlug,
  edit?: (files: ZipFile[]) => ZipFile[],
): Buffer {
  const files = demoFiles(slug);
  return Buffer.from(createZip(edit ? edit(files) : files));
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** Lee un archivo de un ZIP descargado. */
export function unzipText(zip: Uint8Array, name: string): string {
  const entry = readZipEntries(zip)?.find((e) => e.name === name);
  if (!entry) throw new Error(`El ZIP no tiene ${name}`);
  const data = readZipEntry(zip, entry, 25 * 1024 * 1024);
  if (!data) throw new Error(`No se pudo leer ${name}`);
  return new TextDecoder().decode(data);
}

/**
 * Captura real de la demo a 1440 × 900 (la que pide la ficha). Se hace en el
 * momento, de la misma versión que se publica.
 */
export async function demoScreenshot(
  browser: Browser,
  slug: DemoSlug,
): Promise<Buffer> {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto(
    pathToFileURL(join(ROOT, "demos", slug, "paquete", "artifact.html")).href,
  );
  const shot = await page.screenshot();
  await context.close();
  return shot;
}

/**
 * Publica una demo ya aprobada, como si hubiera pasado la revisión: paquete
 * final que monta Glivik (mismo código que la subida), portada y captura real.
 * Sirve de punto de partida para los escenarios de comprador.
 */
export async function publishDemo(input: {
  browser: Browser;
  creatorId: string;
  slug: DemoSlug;
  token: string;
}): Promise<{ id: string; slug: string; title: string; sha256: string }> {
  const db = admin();
  const demo = DEMOS[input.slug];
  const { data: category } = await db
    .from("categories")
    .select("id")
    .eq("slug", demo.category)
    .single();
  const title = `${demo.title} ${input.token}`;
  const slug = `${input.slug}-${input.token}`.toLowerCase();
  const tests = new TextDecoder().decode(
    demoFiles(input.slug).find((f) => f.name === "TESTS.md")!.data,
  );
  const { data: artifact, error } = await db
    .from("artifacts")
    .insert({
      creator_id: input.creatorId,
      slug,
      title,
      tagline: `Demo ${demo.id} del catálogo piloto`,
      description_md: `Producto ${demo.id} del catálogo piloto de Glivik.\n\n${tests.split("\n## ")[0]}`,
      requirements_md:
        "Navegador actual con JavaScript. Para reconstruirlo en Claude: artefactos y creación de archivos activados.",
      category_id: category?.id ?? null,
      price_cents: demo.priceCents,
      license_type: "personal",
      status: "approved",
      published_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) throw new Error(`Ficha ${input.slug}: ${error.message}`);

  const assembled = assemblePackage({
    bytes: demoZip(input.slug),
    productId: artifact.id,
    version: "1.0.0",
    license: "personal",
  });
  if (!assembled.ok)
    throw new Error(`Paquete ${input.slug} rechazado al montarlo`);
  const path = `${input.creatorId}/${artifact.id}/package/1-v1.0.0.zip`;
  const up = await db.storage
    .from("artifact-files")
    .upload(path, assembled.zip, { contentType: "application/zip" });
  if (up.error) throw new Error(`Subir ${input.slug}: ${up.error.message}`);
  const { error: vError } = await db.from("artifact_versions").insert({
    artifact_id: artifact.id,
    version: "1.0.0",
    file_path: path,
    file_size: assembled.zip.byteLength,
    sha256: assembled.sha256,
    manifest_json: assembled.manifest,
    prompt_md: assembled.docs.prompt || null,
    tests_md: assembled.docs.tests || null,
    changelog_md: "Primera versión.",
    review_status: "approved",
    is_current: true,
  });
  if (vError) throw new Error(`Versión ${input.slug}: ${vError.message}`);

  const shot = await demoScreenshot(input.browser, input.slug);
  const shotPath = `${input.creatorId}/${artifact.id}/media/captura-1.png`;
  await db.storage
    .from("artifact-media")
    .upload(shotPath, shot, { contentType: "image/png" });
  await db.from("artifact_media").insert({
    artifact_id: artifact.id,
    type: "image",
    path: shotPath,
    sort_order: 0,
  });
  await db
    .from("artifacts")
    .update({ cover_path: shotPath })
    .eq("id", artifact.id);
  return { id: artifact.id, slug, title, sha256: assembled.sha256 };
}

/** Deja al creador listo para cobrar (cuenta de Stripe conectada y activa). */
export async function enableCharges(creatorId: string): Promise<void> {
  const { error } = await admin()
    .from("profiles")
    .update({
      stripe_account_id: `acct_e2e${creatorId.replace(/-/g, "").slice(0, 12)}`,
      charges_enabled: true,
      payouts_enabled: true,
    })
    .eq("id", creatorId);
  if (error) throw new Error(`Cobros del creador: ${error.message}`);
}

/*
 * Webhook de Stripe sin salir a internet: el evento se firma con el mismo
 * secreto de pruebas que tiene la web local (E2E_STRIPE_WEBHOOK_SECRET). Es el
 * camino real de la web: comprobar la firma, ignorar repetidos y actualizar el
 * pedido, la licencia y el libro contable.
 */
export const webhookSecret = process.env.E2E_STRIPE_WEBHOOK_SECRET;

export function signedEvent(event: object): {
  body: string;
  signature: string;
} {
  if (!webhookSecret) throw new Error("Falta E2E_STRIPE_WEBHOOK_SECRET");
  const body = JSON.stringify(event);
  const stripe = new Stripe("sk_test_firma_local_sin_red");
  return {
    body,
    signature: stripe.webhooks.generateTestHeaderString({
      payload: body,
      secret: webhookSecret,
    }),
  };
}

let counter = 0;
/** Identificador de evento único con el prefijo de Stripe. */
export function eventId(): string {
  counter += 1;
  return `evt_e2e_${Date.now()}_${counter}_${Math.floor(Math.random() * 1e6)}`;
}

/** Cliente de Supabase con la sesión de una persona (respeta RLS, como la web). */
export async function userClient(email: string) {
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.E2E_SUPABASE_URL!;
  const key = process.env.E2E_SUPABASE_PUBLISHABLE_KEY!;
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword({
    email,
    password: PASSWORD,
  });
  if (error) throw new Error(`Login de ${email}: ${error.message}`);
  return client;
}

/** Cliente sin sesión: lo que ve cualquiera con la clave pública. */
export async function anonClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(
    process.env.E2E_SUPABASE_URL!,
    process.env.E2E_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
