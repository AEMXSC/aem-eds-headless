# Chapter 3: Fetch records on the server

**Goal:** read published records in server components, so the content is in the HTML your
server sends.

**Starts at:** tag `ch2-end` · **Ends at:** tag `ch3-end`

## Why on the server

Most AI crawlers (GPTBot, ClaudeBot, PerplexityBot) don't run JavaScript. If a component
fetches records in the browser (`useEffect`, a client-side SWR call), the HTML your server
sends is empty and those crawlers see nothing. Fetch in server components and the text is
there before any JavaScript runs. Chapter 6 adds a check for exactly this.

## 1. `src/lib/sc.ts`: one file for all reads

`sc.ts` has no dependencies; you can copy it into any Next.js app. It reads the Structured
Content API in two steps:

1. The **query index** (`sc-api …/query.json?q=schemaName:<schema>`) lists a schema's records.
2. Each record is re-read from **`da-sc`**, which serves the current published copy. A publish
   shows straight away even if the index lags, and a 404 drops unpublished records.

```ts
import { listRecords, getRecordBySlug, tierOf } from '@/lib/sc';

const adventures = await listRecords('wknd-adventure', { folder: 'adventures', tier });
const trek = await getRecordBySlug('wknd-adventure', 'patagonia-w-trek', { folder: 'adventures', tier });
trek?.data.headline; // string, typed from the schema
trek?.data.hedline;  // compile error: the schema has no "hedline"
```

Configuration comes from the environment (`.env.example` lists it all):

| Variable | Default | What it is |
|---|---|---|
| `SC_ORG`, `SC_SITE` | `aemxsc`, `wknd-adventures` | the DA site the records live in |
| `SC_ROOT` | `/wknd-next` | the folder holding this app's records |
| `SC_TIER` | `live` | the tier read when a request doesn't ask |

## 2. Tiers: `?tier=preview`

`tierOf(searchParams.tier)` returns `preview` when the URL asks for it, otherwise the default.
SC Studio opens your app with `?tier=preview`, so authors see previewed changes; everyone else
gets `live`. `linkTo(href, tier)` keeps the parameter on links inside the app.

Caching follows the tier:

| Tier | Cached | Why |
|---|---|---|
| `live` | 60 seconds (`next: { revalidate: 60 }`) | visitors get fast pages; a publish shows within a minute |
| `preview` | never (`cache: 'no-store'`) | authors see their change on the next load |

Change `LIVE_REVALIDATE_SECONDS` in `sc.ts` to trade freshness for load.

## 3. Keep queries in one place

`src/lib/content.ts` holds the app's own queries (which folder, which order), so pages stay
simple:

```ts
export async function getAdventures(tier: Tier): Promise<Adventure[]> {
  return (await listRecords('wknd-adventure', { folder: 'adventures', tier })).sort(byOrder);
}
```

## 4. Render them

`src/app/page.tsx` is an async server component:

```tsx
export default async function Home({ searchParams }: PageProps) {
  const tier = tierOf((await searchParams).tier);
  const [adventures, notes] = await Promise.all([getAdventures(tier), getFieldNotes(tier)]);
  …
```

## Check it works

```bash
npm run dev
```

- `http://localhost:3000/` lists five adventures and three field notes. (At the end of
  chapter 4 it looks like this:)

  ![The WKND Adventures home page: a heading, then cards for the Patagonia, Costa Rica and Lofoten adventures](images/app-home.jpg)

- View the page source: the headlines are in the HTML.
- `npm test` passes (the reads are tested with a mocked `fetch`).

**This chapter's changes:** [`ch2-end...ch3-end`](https://github.com/AEMXSC/aem-eds-headless/compare/ch2-end...ch3-end)

**Next:** [Chapter 4: Render with one helper](04-render-with-one-helper.md)
