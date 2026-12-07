/** Enlace para compartir con UTM (Anexo B.6): utm_source=share, utm_medium=social. */
export function shareUrl(url: string, campaign: string): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", "share");
  u.searchParams.set("utm_medium", "social");
  u.searchParams.set("utm_campaign", campaign.slice(0, 80));
  return u.toString();
}
