import { templateZip } from "@/lib/package/template";

/** Plantilla de paquete para creadores, sin cuenta (PKG-06). */
export function GET(): Response {
  const zip = templateZip();
  return new Response(zip.buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition":
        'attachment; filename="glivik-plantilla-paquete.zip"',
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
