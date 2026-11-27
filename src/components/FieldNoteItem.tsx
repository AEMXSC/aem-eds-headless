import type { FieldNote } from '@/lib/content';
import { editable, paragraphs } from '@/lib/sc';

const n = editable('wknd-field-note');

export default function FieldNoteItem({ note }: { readonly note: FieldNote }) {
  const { data } = note;
  return (
    <li className="note" {...n.record(note)}>
      {data.image ? <img {...n.field('image')} src={data.image} alt={data.imageAlt ?? ''} loading="lazy" /> : null}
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
