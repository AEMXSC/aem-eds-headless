import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// Everyone may crawl, AI crawlers included. Preview pages (?tier=preview) carry their own noindex.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
