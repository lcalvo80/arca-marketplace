import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/** Link, redirect y hooks que añaden el prefijo de idioma (/es, /en) a las rutas internas. */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
