import type { Adventure } from '@/lib/content';
import {
  editable, linkTo, paragraphs, recordImage, type Tier,
} from '@/lib/sc';

const a = editable('wknd-adventure');

export default function AdventureCard({ adventure, tier }: { readonly adventure: Adventure; readonly tier: Tier }) {
  const { data } = adventure;
  const image = recordImage(data, tier);
  return (
    <article className="card" {...a.record(adventure)}>
      {image.src ? <img {...a.field('image')} src={image.src} alt={image.alt} loading="lazy" /> : null}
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
