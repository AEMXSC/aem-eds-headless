import type { MetadataRoute } from 'next';
import { getAdventures } from '@/lib/content';
import { siteUrl } from '@/lib/site';

// Next.js needs a literal here; keep it equal to LIVE_REVALIDATE_SECONDS in sc.ts
export const revalidate = 60;

// Published records only: the sitemap is for search engines and AI crawlers, never the preview tier.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const adventures = await getAdventures('live');
  return [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1 },
    ...adventures.map((a) => ({ url: `${base}/adventures/${a.slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
  ];
}
