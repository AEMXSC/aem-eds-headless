import { notFound } from 'next/navigation';
import { getAdventure } from '@/lib/content';
import { editable, paragraphs, tierOf } from '@/lib/sc';

const a = editable('wknd-adventure');

interface PageProps {
  readonly params: Promise<{ slug: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdventurePage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const adventure = await getAdventure(slug, tierOf(query.tier));
  if (!adventure) notFound();
  const { data } = adventure;

  return (
    <article className="adventure" {...a.record(adventure)}>
      {data.image ? <img className="adventure-hero" {...a.field('image')} src={data.image} alt={data.imageAlt ?? ''} /> : null}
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
