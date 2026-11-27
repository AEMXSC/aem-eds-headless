import type { Adventure } from '@/lib/content';
import {
  editable, linkTo, paragraphs, type Tier,
} from '@/lib/sc';

const a = editable('wknd-adventure');

export default function AdventureCard({ adventure, tier }: { readonly adventure: Adventure; readonly tier: Tier }) {
  const { data } = adventure;
  return (
    <article className="card" {...a.record(adventure)}>
      {data.image ? <img {...a.field('image')} src={data.image} alt={data.imageAlt ?? ''} loading="lazy" /> : null}
      <div className="card-body">
        {data.pretitle ? <p className="pretitle" {...a.field('pretitle')}>{data.pretitle}</p> : null}
        <h3>
          <a href={linkTo(`/adventures/${adventure.slug}`, tier)} {...a.field('headline')}>{data.headline}</a>
        </h3>
        {data.detail ? (
          <div {...a.field('detail')}>
            {paragraphs(data.detail).map((p) => <p key={p}>{p}</p>)}
          </div>
        ) : null}
      </div>
    </article>
  );
}
