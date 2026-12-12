# Already have a browser-only React app?

The tutorial uses Next.js because it renders on the server (chapter 3). If your app is a
browser-only React app (Vite, Create React App) you can still make it editable in SC Studio
today, with the same helper and the same markup. The one thing it can't do is be read by most
AI crawlers, and this page says what to do about that.

**Working example:** [`examples/react-vite`](../examples/react-vite) (see its README to run it).

![The React + Vite example open in SC Studio: the Patagonia headline is being edited in the app, and the rail's Headline field shows the same text](images/react-spa-studio.jpg)

## What's the same

| | Next.js (the tutorial) | Browser-only React |
|---|---|---|
| Content model, `npm run schemas` | chapter 1 | the same |
| Markup: `editable()`, `paragraphs()` | chapter 4 | the same |
| The two SC Studio tags | in `layout.tsx` | in `index.html` |
| Editing in SC Studio | chapter 5 | the same: inline editing, the rail, images, Publish |
| Records read | on the server | in the browser (the APIs allow it) |
| AI crawlers can read the content | yes | **no** (see below) |

## 1. Copy two files

Copy `src/lib/sc.ts` and `src/lib/schemas.gen.ts` into your app (any folder), and the
generator from chapter 1 if you'll change schemas. Your bundler needs to handle TypeScript;
Vite does out of the box.

## 2. Add two tags to `index.html`

```html
<!-- SC Studio: which DA site the records come from -->
<meta name="sc:site" content="<org>/<site>" />
<!-- SC Studio's bridge: does nothing unless the page is opened inside SC Studio -->
<script src="https://main--sc-studio--aemxsc.aem.live/bridge.js" defer></script>
```

## 3. Read records in the browser

A browser app has no `process.env`, so pass the settings to `scConfig()`. With Vite, use
`VITE_*` variables:

```jsx
import { editable, listRecords, paragraphs, recordImage, scConfig, tierOf } from './lib/sc';

const config = scConfig({
  SC_ORG: import.meta.env.VITE_SC_ORG,     // .env: VITE_SC_ORG=<org>
  SC_SITE: import.meta.env.VITE_SC_SITE,   //       VITE_SC_SITE=<site>
  SC_ROOT: import.meta.env.VITE_SC_ROOT,   //       VITE_SC_ROOT=/wknd-next
});
// SC Studio opens the app with ?tier=preview so authors see previewed records
const tier = tierOf(new URLSearchParams(window.location.search).get('tier'), config);

useEffect(() => {
  listRecords('wknd-adventure', { folder: 'adventures', tier, config }).then(setAdventures);
}, []);
```

Only published (and previewed) records are readable, and no token is involved, so this is safe
in the browser.

## 4. Mark records and fields

Exactly as in chapter 4:

```jsx
const a = editable('wknd-adventure');
const image = recordImage(data, tier, config); // { src, alt }: never use the field's value as src

<article {...a.record(adventure)}>
  <img {...a.field('image')} src={image.src} alt={image.alt} />
  <h2 {...a.field('headline')}>{data.headline}</h2>
  <div {...a.field('detail')}>{paragraphs(data.detail).map((p) => <p key={p}>{p}</p>)}</div>
</article>
```

SC Studio finds records after React renders them, and again after client-side navigation.

`npm run check:editable` reads the HTML the server sends, so for a browser-only app it finds the
two tags but no records. Check the markup in SC Studio instead: every record should outline
when you hover it.

## The trade-off: AI crawlers

GPTBot, ClaudeBot and PerplexityBot generally don't run JavaScript. For the example app they
receive `index.html`: the two tags and an empty `<div id="root">`, and none of the adventures.
Googlebot does run JavaScript, but later and less reliably.

Editing works from day one either way. When search and AI visibility matter, move the reads to
where the HTML is made:

| Option | Effort | What changes |
|---|---|---|
| **React Router framework mode** (formerly Remix) | moderate | your components stay; loaders fetch records on the server |
| **Next.js** | larger | follow this tutorial; components mostly carry over |
| **Astro** with React islands | moderate | pages render on the server; interactive parts stay React |
| **Pre-render at build time** | small | a pre-rendering step writes HTML per route; content updates need a rebuild |

Whichever you pick, the markup from step 4 doesn't change, and chapter 6's `check:crawlable`
tells you when it's working.
