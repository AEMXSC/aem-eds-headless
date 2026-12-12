import AdventureCard from '@/components/AdventureCard';
import FieldNoteItem from '@/components/FieldNoteItem';
import { getAdventures, getFieldNotes } from '@/lib/content';
import { tierOf } from '@/lib/sc';

interface PageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function Home({ searchParams }: PageProps) {
  const tier = tierOf((await searchParams).tier);
  const [adventures, notes] = await Promise.all([getAdventures(tier), getFieldNotes(tier)]);

  return (
    <>
      <section className="intro">
        <h1>WKND Adventures</h1>
        <p>Guided trips and field notes from people who have walked, paddled and ridden them.</p>
      </section>

      <section className="section" aria-labelledby="adventures">
        <h2 id="adventures">Adventures</h2>
        {adventures.length ? (
          <div className="grid">
            {adventures.map((adventure) => <AdventureCard key={adventure.path} adventure={adventure} tier={tier} />)}
          </div>
        ) : <p className="empty">No adventures are published yet.</p>}
      </section>

      <section className="section" aria-labelledby="field-notes">
        <h2 id="field-notes">Field notes</h2>
        {notes.length ? (
          <ul className="notes">
            {notes.map((note) => <FieldNoteItem key={note.path} note={note} tier={tier} />)}
          </ul>
        ) : <p className="empty">No field notes are published yet.</p>}
      </section>
    </>
  );
}
