import { connection } from "next/server";

// Endpoint de salud para el smoke test de cada despliegue.
// `connection()` obliga a responder en cada petición, sin prerenderizar.
export async function GET() {
  await connection();
  return Response.json({
    status: "ok",
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
    env: process.env.VERCEL_ENV ?? "development",
  });
}
