import { z } from "zod";

// Sin compilación de validadores con `new Function`: la CSP de la web no
// permite `eval`, y así Zod no lo intenta (ni deja un aviso en el navegador).
z.config({ jitless: true });

export { z };
