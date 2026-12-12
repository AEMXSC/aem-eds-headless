import { useEffect, useState } from 'react';
// the same helper as the Next.js app; copy it (and schemas.gen.ts) into your own src/lib
import {
  editable, listRecords, paragraphs, recordImage, scConfig, tierOf,
} from '../../../src/lib/sc.ts';

// A browser app has no process.env: pass the values in (Vite exposes VITE_* variables)
const config = scConfig({
  SC_ORG: import.meta.env.VITE_SC_ORG,
  SC_SITE: import.meta.env.VITE_SC_SITE,
  SC_ROOT: import.meta.env.VITE_SC_ROOT,
});
// SC Studio opens the app with ?tier=preview so authors see previewed records
const tier = tierOf(new URLSearchParams(window.location.search).get('tier'), config);
const a = editable('wknd-adventure');

export default function App() {
  const [adventures, setAdventures] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    listRecords('wknd-adventure', { folder: 'adventures', tier, config })
      .then((list) => setAdventures(list.sort((x, y) => (x.data.order ?? 99) - (y.data.order ?? 99))))
      .catch((e) => setError(`The adventures could not be loaded: ${e.message}`));
  }, []);

  return (
    <main>
      <h1>WKND Adventures</h1>
      {error ? <p className="empty">{error}</p> : null}
      {!adventures && !error ? <p className="empty">Loading adventures…</p> : null}
      <div className="grid">
        {adventures?.map((adventure) => {
          const { data } = adventure;
          const image = recordImage(data, tier, config); // { src, alt }, whatever shape the record stores
          return (
            <article className="card" key={adventure.path} {...a.record(adventure)}>
              {image.src ? <img {...a.field('image')} src={image.src} alt={image.alt} /> : null}
              <div className="card-body">
                {data.pretitle ? <p className="pretitle" {...a.field('pretitle')}>{data.pretitle}</p> : null}
                <h2 {...a.field('headline')}>{data.headline}</h2>
                {data.detail ? (
                  <div {...a.field('detail')}>
                    {paragraphs(data.detail).map((p) => <p key={p}>{p}</p>)}
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
