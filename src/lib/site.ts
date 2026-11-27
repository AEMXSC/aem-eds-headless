// The app's public address, for canonical links, the sitemap and JSON-LD. SITE_URL wins; on
// Vercel the production domain is used; locally, localhost.
export function siteUrl(): string {
  const explicit = process.env.SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return `http://localhost:${process.env.PORT || 3000}`;
}

/** A description for search results: the first paragraph, cut at a word near 160 characters. */
export function summary(text: string | undefined, max = 160): string {
  const first = (text ?? '').split(/\n\s*\n/)[0]?.replace(/\s+/g, ' ').trim() ?? '';
  if (first.length <= max) return first;
  return `${first.slice(0, first.lastIndexOf(' ', max - 1)).replace(/[,;:.]$/, '')}…`;
}

/** JSON for a <script type="application/ld+json">, safe to inline in HTML. */
export const jsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c');
