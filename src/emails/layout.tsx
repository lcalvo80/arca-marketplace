import type { ReactNode } from "react";
import { emailCopy } from "./copy";
import type { Locale } from "@/lib/i18n/locale";

/*
 * Plantilla común de los correos: cabecera con la marca, cuerpo y pie con el
 * aviso legal. Estilos en línea y tablas: es lo que entienden los clientes de
 * correo. React escapa el texto, así que lo que escriben creadores y
 * compradores no puede inyectar HTML.
 */

export const colors = {
  bg: "#f7f7f4",
  text: "#1a1a1a",
  muted: "#555555",
  faint: "#888888",
  link: "#0f5f55",
  button: "#111111",
} as const;

const font = "Arial, Helvetica, sans-serif";

export function EmailLayout({
  preview,
  children,
  footer,
  locale = "es",
}: {
  /** Idioma de quien lo recibe (C9). */
  locale?: Locale;
  /** Texto que muestran los clientes de correo junto al asunto. */
  preview: string;
  children: ReactNode;
  /** Línea extra del pie (p. ej. cómo dejar de recibir el correo). */
  footer?: ReactNode;
}) {
  const c = emailCopy(locale);
  return (
    <html lang={c.lang}>
      {/* Correo, no página de Next: aquí sí va <head> a mano. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <meta httpEquiv="Content-Type" content="text/html; charset=UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body
        style={{
          margin: 0,
          background: colors.bg,
          fontFamily: font,
          color: colors.text,
        }}
      >
        <div style={{ display: "none", maxHeight: 0, overflow: "hidden" }}>
          {preview}
        </div>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
          <tbody>
            <tr>
              <td align="center" style={{ padding: "32px 16px" }}>
                <table
                  role="presentation"
                  width="100%"
                  cellPadding={0}
                  cellSpacing={0}
                  style={{ maxWidth: 520 }}
                >
                  <tbody>
                    <tr>
                      <td
                        style={{
                          paddingBottom: 24,
                          fontSize: 20,
                          fontWeight: "bold",
                        }}
                      >
                        glivik
                      </td>
                    </tr>
                    <tr>
                      <td>{children}</td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          paddingTop: 32,
                          fontSize: 12,
                          color: colors.faint,
                        }}
                      >
                        {footer ? (
                          <p style={{ margin: "0 0 8px" }}>{footer}</p>
                        ) : null}
                        <p style={{ margin: 0 }}>{c.footer}</p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <h1 style={{ fontSize: 24, margin: "0 0 16px", lineHeight: 1.3 }}>
      {children}
    </h1>
  );
}

export function Text({
  children,
  muted,
}: {
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <p
      style={{
        fontSize: muted ? 14 : 16,
        lineHeight: 1.5,
        color: muted ? colors.muted : colors.text,
        margin: "0 0 16px",
      }}
    >
      {children}
    </p>
  );
}

export function ButtonLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <p style={{ margin: "8px 0 24px" }}>
      <a
        href={href}
        style={{
          display: "inline-block",
          background: colors.button,
          color: "#ffffff",
          textDecoration: "none",
          padding: "12px 20px",
          borderRadius: 999,
          fontSize: 15,
        }}
      >
        {children}
      </a>
    </p>
  );
}

export function Quote({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        borderLeft: `3px solid ${colors.link}`,
        padding: "8px 12px",
        margin: "0 0 16px",
        background: "#ffffff",
        fontSize: 14,
        lineHeight: 1.5,
        whiteSpace: "pre-line",
      }}
    >
      {children}
    </div>
  );
}

export function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} style={{ color: colors.link }}>
      {children}
    </a>
  );
}
