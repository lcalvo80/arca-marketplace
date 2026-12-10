import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import {
  LOGO_WIDTH,
  MARK_TILE_RADIUS,
  MARK_TILES,
  MARK_WIDTH,
  WORDMARK,
  WORDMARK_STROKE,
} from "@/lib/brand-mark";
import { socialFormats, type SocialFormat } from "./social-formats";

const INK = "#0B0B0F";
const PAPER = "#FAFAF7";
const SIGNAL = "#C8F25A";
const MUTED = "#A8A29E";

function Mark({ size, withWord = true }: { size: number; withWord?: boolean }) {
  const viewWidth = withWord ? LOGO_WIDTH : MARK_WIDTH;
  return (
    <svg
      width={(size * viewWidth) / 32}
      height={size}
      viewBox={`0 0 ${viewWidth} 32`}
    >
      {MARK_TILES.map(({ x, y, width, height, opacity }) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={width}
          height={height}
          rx={MARK_TILE_RADIUS}
          fill={SIGNAL}
          fillOpacity={opacity}
        />
      ))}
      {withWord ? (
        <path
          d={WORDMARK}
          fill="none"
          stroke={PAPER}
          strokeWidth={WORDMARK_STROKE}
          strokeLinejoin="miter"
        />
      ) : null}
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
  eyebrow = "glivik",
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
