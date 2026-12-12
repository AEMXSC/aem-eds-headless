import type { FieldNote } from '@/lib/content';
import {
  editable, paragraphs, recordImage, type Tier,
} from '@/lib/sc';

const n = editable('wknd-field-note');

export default function FieldNoteItem({ note, tier }: { readonly note: FieldNote; readonly tier: Tier }) {
  const { data } = note;
  const image = recordImage(data, tier);
  return (
    <li className="note" {...n.record(note)}>
      {image.src ? <img {...n.field('image')} src={image.src} alt={image.alt} loading="lazy" /> : null}
      <div className="note-body">
        <h3 {...n.field('headline')}>{data.headline}</h3>
        {data.main ? (
          <div {...n.field('main')}>
            {paragraphs(data.main).map((p) => <p key={p}>{p}</p>)}
          </div>
        ) : null}
      </div>
    </li>
  );
}
