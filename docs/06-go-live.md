# Chapter 6: Go live and get found

**Goal:** deploy the app, and make sure search engines and AI assistants can read, cite and
link to every published record.

**Starts at:** tag `ch5-end` · **Ends at:** tag `ch6-end`

## The rule

A crawler can only read what is in the HTML your server sends. Most AI crawlers (GPTBot,
ClaudeBot, PerplexityBot) don't run JavaScript. This app already renders records on the server
(chapter 3), so the text is there. This chapter adds what helps them find, describe and cite it,
and a check that proves it.

| Rendering | Content in the delivered HTML | AI crawlers |
|---|---|---|
| Server components, as here (also Astro, React Router framework mode) | yes | can read it |
| Static generation or pre-rendering | yes | can read it |
| A browser-only React app fetching in `useEffect` | no, an empty `<div id="root">` | see nothing |

The host doesn't change this: the same app on Vercel, Netlify, AWS or a Node server sends the
same HTML.

## 1. A page per record (done in chapter 4)

`/adventures/[slug]` gives each adventure a URL that can be linked and cited.

## 2. Metadata from the record

`generateMetadata` in `src/app/adventures/[slug]/page.tsx` builds the title, description,
canonical URL and social image from the record. Preview pages (`?tier=preview`) are marked
`noindex`, so authors' unpublished changes never get indexed.

## 3. Structured data (JSON-LD)

Each adventure page includes a schema.org `TouristTrip`, rendered on the server:

```tsx
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData(adventure)) }} />
```

`jsonLd()` escapes `<`, so a record's text can't close the script tag. Pick the schema.org type
that fits each of your schemas: `Product`, `Article`, `Event`, `FAQPage`…

## 4. Sitemap and robots

- `src/app/sitemap.ts` lists the home page and every published adventure (live tier only).
- `src/app/robots.ts` allows all crawlers and points to the sitemap.

Set `SITE_URL` to your public address. On Vercel the production domain is used automatically.

## 5. Prove it: `check:crawlable`

```bash
npm run dev
npm run check:crawlable
```

```text
ok   200 http://localhost:3000/
ok   200 http://localhost:3000/adventures/patagonia-w-trek  JSON-LD: TouristTrip
…
8 of 8 published records are readable without JavaScript.
```

It fetches every page in your sitemap the way GPTBot does, ignores `noindex` pages, and checks
that each published record's headline is in at least one page's HTML. Run it after each deploy:

```bash
APP_URL=https://your-app.vercel.app/ npm run check:crawlable
```

## 6. Deploy

1. Push the repo and import it in Vercel (or any Node host). No build settings are needed.
2. Set `SC_ORG`, `SC_SITE`, `SC_ROOT` and `SITE_URL` in the project's environment variables.
3. Add the production URL to your site's `channels` sheet (chapter 2), so SC Studio can edit it.
4. Run `check:editable` and `check:crawlable` against the deployment.

## How a publish reaches visitors

| Step | When visitors see it |
|---|---|
| Author publishes in SC Studio or DA | the record is live and reindexed at once |
| This app's cached read expires | within 60 seconds (`LIVE_REVALIDATE_SECONDS`) |
| Crawlers | on their next visit; the sitemap tells them what exists |

**This chapter's changes:** [`ch5-end...ch6-end`](https://github.com/AEMXSC/aem-eds-headless/compare/ch5-end...ch6-end)

**Done.** See [Best practices](reference/best-practices.md) for the checklist to use on your
own app.
