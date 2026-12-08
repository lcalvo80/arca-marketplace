import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { socialFormats, type SocialFormat } from "./social-formats";

const INK = "#0B0B0F";
const PAPER = "#FAFAF7";
const SIGNAL = "#C8F25A";
const MUTED = "#A8A29E";

function Mark({ size, withWord = true }: { size: number; withWord?: boolean }) {
  const width = withWord ? (size * 110) / 32 : size;
  return (
    <svg width={width} height={size} viewBox={`0 0 ${withWord ? 110 : 32} 32`}>
      <path
        d={
          "M6 28 13.2 10.5M26 28 18.8 10.5M9.6 20.5h12.8" +
          (withWord
            ? "M56 12v14M56 19a7 7 0 1 1-14 0 7 7 0 0 1 14 0M62 26V18a6 6 0 0 1 6-6h1.5M87.95 14.05a7 7 0 1 0 0 9.9M107 12v14M107 19a7 7 0 1 1-14 0 7 7 0 0 1 14 0"
            : "")
        }
        fill="none"
        stroke={PAPER}
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 1.2 17.15 4.35 20.3 5.5 17.15 6.65 16 9.8 14.85 6.65 11.7 5.5 14.85 4.35Z"
        fill={SIGNAL}
      />
    </svg>
  );
}

type BrandImageOptions = {
  format?: SocialFormat;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
};

/** Imagen de marca para OG y redes: fondo ink, logo, titular y acento signal. */
export function brandImage({
  format = "og",
  title = siteConfig.tagline,
  subtitle = "Herramientas descargables para Claude.",
  eyebrow = "arca",
}: BrandImageOptions = {}) {
  const { width, height } = socialFormats[format];
  const base = Math.min(width, height);

  if (format === "avatar") {
    return new ImageResponse(
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: INK,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Mark size={base * 0.6} withWord={false} />
      </div>,
      { width, height },
    );
  }

  const banner = width / height > 2.5;
  const pad = Math.round(base * (banner ? 0.16 : 0.09));
  const titleSize = Math.round(banner ? height * 0.17 : base * 0.09);

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: banner ? "row" : "column",
        justifyContent: "space-between",
        alignItems: banner ? "center" : "flex-start",
        width: "100%",
        height: "100%",
        padding: pad,
        background: INK,
        backgroundImage: `radial-gradient(circle at 85% 0%, rgba(200,242,90,0.18), transparent 55%), radial-gradient(circle at 0% 100%, rgba(14,94,90,0.35), transparent 55%)`,
        color: PAPER,
        fontFamily: "sans-serif",
      }}
    >
      <Mark size={Math.round(base * (banner ? 0.22 : 0.075))} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: titleSize * 0.35,
          maxWidth: banner ? "60%" : "90%",
        }}
      >
        {banner ? null : (
          <div
            style={{
              display: "flex",
              color: SIGNAL,
              fontSize: titleSize * 0.32,
              letterSpacing: 4,
              textTransform: "uppercase",
            }}
          >
            {eyebrow}
          </div>
        )}
        <div
          style={{
            display: "flex",
            fontSize: titleSize,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: -1,
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              display: "flex",
              fontSize: titleSize * 0.42,
              color: MUTED,
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>,
    { width, height },
  );
}
