/**
 * Uses the icon published by a tool's official website when no curated logo URL
 * is stored. The Google favicon endpoint serves the favicon from that domain;
 * no logo artwork is copied into this project.
 */
export function getToolLogoUrl(logoUrl?: string, websiteUrl?: string): string | undefined {
  if (logoUrl?.trim()) {
    return logoUrl.trim();
  }

  if (!websiteUrl) {
    return undefined;
  }

  try {
    const { hostname } = new URL(websiteUrl);
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=128`;
  } catch {
    return undefined;
  }
}
