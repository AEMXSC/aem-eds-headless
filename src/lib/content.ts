// The app's own queries, built on sc.ts. Keeping them here means pages never build paths or
// sort records themselves.
import { ungroup } from './adventure-groups.ts';
import { getRecordBySlug, listRecords, type ScRecord, type Tier } from './sc.ts';

export type Adventure = ScRecord<'wknd-adventure'>;
export type FieldNote = ScRecord<'wknd-field-note'>;

const byOrder = (a: Adventure, b: Adventure): number => (a.data.order ?? Infinity) - (b.data.order ?? Infinity)
  || a.title.localeCompare(b.title);

// the site groups an adventure's fields in card and booking (adventure-groups.ts)
const flat = (record: Adventure): Adventure => ({ ...record, data: ungroup(record.data) });

export async function getAdventures(tier: Tier): Promise<Adventure[]> {
  return (await listRecords('wknd-adventure', { folder: 'adventures', tier })).map(flat).sort(byOrder);
}

export async function getAdventure(slug: string, tier: Tier): Promise<Adventure | null> {
  const record = await getRecordBySlug('wknd-adventure', slug, { folder: 'adventures', tier });
  return record ? flat(record) : null;
}

export async function getFieldNotes(tier: Tier): Promise<FieldNote[]> {
  return (await listRecords('wknd-field-note', { folder: 'field-notes', tier }))
    .sort((a, b) => a.title.localeCompare(b.title));
}
