import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAdventure, type Adventure } from '@/lib/content';
import {
  editable, paragraphs, recordImage, tierOf, type Tier,
} from '@/lib/sc';
import { jsonLd, siteUrl, summary } from '@/lib/site';

const a = editable('wknd-adventure');

interface PageProps {
  readonly params: Promise<{ slug: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function load({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const tier = tierOf(query.tier);
  return { adventure: await getAdventure(slug, tier), tier };
}

// Title, description, canonical URL and social image from the record. Preview pages are noindex.
export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { adventure, tier } = await load(props);
  if (!adventure) return {};
  const { data } = adventure;
  const image = recordImage(data, tier);
  return {
    title: `${data.headline} | WKND Adventures`,
    description: summary(data.detail),
    alternates: { canonical: `/adventures/${adventure.slug}` },
    openGraph: {
      title: data.headline,
      description: summary(data.detail),
      ...(image.src ? { images: [{ url: image.src, alt: image.alt }] } : {}),
    },
    ...(tier === 'preview' ? { robots: { index: false, follow: false } } : {}),
  };
}

// schema.org TouristTrip: what search engines and AI assistants read as structured facts
function structuredData(adventure: Adventure, tier: Tier) {
  const { data } = adventure;
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: data.headline,
    description: data.detail ? paragraphs(data.detail).join(' ') : undefined,
    image: recordImage(data, tier).src || undefined,
    url: `${siteUrl()}/adventures/${adventure.slug}`,
    provider: { '@type': 'Organization', name: 'WKND Adventures' },
    ...(data.ctaUrl ? { offers: { '@type': 'Offer', url: data.ctaUrl } } : {}),
  };
}

export default async function AdventurePage(props: PageProps) {
  const { adventure, tier } = await load(props);
  if (!adventure) notFound();
  const { data } = adventure;
  const image = recordImage(data, tier);

  return (
    <article className="adventure" {...a.record(adventure)}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData(adventure, tier)) }} />
      {image.src ? <img className="adventure-hero" {...a.field('image')} src={image.src} alt={image.alt} /> : null}
      <div className="adventure-text">
        {data.pretitle ? <p className="pretitle" {...a.field('pretitle')}>{data.pretitle}</p> : null}
        <h1 {...a.field('headline')}>{data.headline}</h1>
        {data.detail ? (
          <div {...a.field('detail')}>
            {paragraphs(data.detail).map((p) => <p key={p}>{p}</p>)}
          </div>
        ) : null}
        {data.ctaUrl && data.callToAction ? (
          <a className="cta" href={data.ctaUrl} {...a.field('callToAction')}>{data.callToAction}</a>
        ) : null}
      </div>
    </article>
  );
}
