import { createZip } from "./zip-writer";

/**
 * Plantilla de paquete para creadores (PKG-06). Se descarga sin cuenta desde
 * /plantilla-paquete.zip. Trae la estructura de PKG-01 con textos guía; el
 * creador sustituye cada archivo por el suyo. El manifest.json es un ejemplo:
 * Glivik asigna productId, versión, licencia y huellas al subirlo.
 */

const ARTIFACT_HTML = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Mi herramienta</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; }
  </style>
</head>
<body>
  <!-- Sustituye este archivo por el HTML autocontenido de tu herramienta:
       HTML, CSS y JavaScript en un solo archivo, sin CDN, API, credenciales
       ni datos reales (PRO-04). -->
  <h1>Mi herramienta</h1>
  <p>Demo</p>
</body>
</html>
`;

const INSTALL_MD = `# Instalación

1. Descomprime el paquete en tu ordenador.
2. Abre una conversación nueva en Claude.
3. Adjunta \`artifact.html\` (y \`TESTS.md\` si tu plan admite varios archivos).
   No adjuntes el .zip completo: no todos los planes lo admiten.
4. Copia el texto de \`PROMPT.md\` y envíalo.
5. Comprueba el resultado con los casos de \`TESTS.md\`.

## Requisitos

- Plan y cliente de Claude en los que lo has probado: [rellenar].
- Capacidades necesarias (por ejemplo, creación de archivos): [rellenar].

## Si algo falla

[Describe los errores habituales y cómo resolverlos.]
`;

const PROMPT_MD = `# Prompt de reconstrucción

Adjunto artifact.html y los casos de TESTS.md en TXT/JSON compatibles.
Crea en mi cuenta un artefacto interactivo independiente con las mismas
funciones, fórmulas, pantallas y datos de ejemplo. Conserva ES/EN,
exportación e importación y restricciones de seguridad. No sustituyas
comportamientos por simulaciones ni añadas servicios externos. Si no
puedes ejecutar alguna función, identifícala; compara los resultados con
los casos adjuntos y entrega también el HTML completo. No necesitas la
conversación ni la cuenta del creador.
`;

const LICENSE_MD = `# Licencia

Indica la licencia del paquete. Tiene que coincidir con la elegida en la
ficha de Glivik (uso personal o uso comercial). Si incluyes material de
terceros, cita su licencia aquí o en THIRD_PARTY_NOTICES.md.
`;

const TESTS_MD = `# Casos de prueba

| ID | Acción | Resultado esperado |
| -- | ------ | ------------------ |
| T01 | Cargar el ejemplo | [qué se ve] |
| T02 | Introducir un dato no válido | [mensaje de error visible] |
| T03 | Reiniciar | [vuelve al estado inicial] |

Registra en cada ejecución: versión, plan y cliente de Claude, fecha,
resultado observado y PASS / FAIL.
`;

const MANIFEST_EXAMPLE = `${JSON.stringify(
  {
    schemaVersion: 1,
    type: "html",
    entrypoint: "artifact.html",
    locales: ["es", "en"],
    requirements: ["Claude con creación de archivos activada"],
    dependencies: [],
    permissions: [],
    installSteps: [
      "Descomprime el paquete.",
      "Adjunta artifact.html en una conversación nueva de Claude.",
      "Envía el texto de PROMPT.md.",
      "Comprueba los casos de TESTS.md.",
    ],
  },
  null,
  2,
)}
`;

const README_MD = `# Plantilla de paquete de Glivik

Estructura obligatoria (especificación V2.0, PKG-01):

- \`artifact.html\`: tu herramienta, en un solo archivo.
- \`INSTALL.md\`: pasos de instalación y requisitos.
- \`PROMPT.md\`: el prompt exacto de reconstrucción.
- \`LICENSE.md\`: la licencia, la misma que eliges en la ficha.
- \`TESTS.md\`: casos de prueba con el resultado esperado.

Opcional: \`manifest.json\` (idiomas, requisitos, dependencias, permisos y
pasos), \`assets/\`, \`examples/\`, \`CHANGELOG.md\` y
\`THIRD_PARTY_NOTICES.md\`.

Límites: 25 MB comprimido, 100 MB descomprimido y 200 archivos. Sin
ejecutables, enlaces simbólicos, otros .zip dentro ni rutas fuera de la
carpeta. Glivik genera el manifest.json final con la huella SHA-256 de cada
archivo: no hace falta escribirla a mano.

Puedes borrar este README antes de subir el paquete.
`;

const enc = (s: string) => new TextEncoder().encode(s);

export const TEMPLATE_FILES: Record<string, string> = {
  "artifact.html": ARTIFACT_HTML,
  "INSTALL.md": INSTALL_MD,
  "PROMPT.md": PROMPT_MD,
  "LICENSE.md": LICENSE_MD,
  "TESTS.md": TESTS_MD,
  "manifest.json": MANIFEST_EXAMPLE,
  "README.md": README_MD,
};

export function templateZip(): Uint8Array {
  return createZip(
    Object.entries(TEMPLATE_FILES).map(([name, text]) => ({
      name,
      data: enc(text),
    })),
  );
}
