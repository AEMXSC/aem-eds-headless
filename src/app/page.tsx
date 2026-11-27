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
        <p>Guided trips and field notes, read from AEM structured content on the server.</p>
      </section>
      <section className="section">
        <h2>Adventures</h2>
        <ul>
          {adventures.map((a) => <li key={a.path}>{a.data.headline}</li>)}
        </ul>
      </section>
      <section className="section">
        <h2>Field notes</h2>
        <ul>
          {notes.map((n) => <li key={n.path}>{n.data.headline}</li>)}
        </ul>
      </section>
    </>
  );
}
