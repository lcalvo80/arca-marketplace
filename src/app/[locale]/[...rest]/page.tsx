import { notFound } from "next/navigation";

// Cualquier ruta desconocida bajo /es o /en muestra la página 404 con el layout del idioma.
export default function CatchAll() {
  notFound();
}
