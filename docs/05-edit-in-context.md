# Chapter 5: Edit in context with SC Studio

**Goal:** open your running app in SC Studio and edit records in place: click a headline and
type, or pick a field in the right rail, and watch the app update as you go.

**Starts at:** tag `ch4-end` · **Ends at:** tag `ch5-end`

## What SC Studio is

SC Studio is an editor inside Experience Workspace (`https://da.live/app/aemxsc/sc-studio/studio`).
You type your app's address; it opens the app, finds the records on the page from the markup
you added in chapter 4, and gives authors what Universal Editor gives them:

- **Inline editing** of text and long text, right in the app.
- **A properties rail** with the record's full form, image cards with AEM Assets (Content
  Advisor) and upload, undo and redo.
- **Publish** to Preview or Live, for the records on the page.
- **Edit and Preview modes**, and phone, tablet and desktop sizes.

It is built by AEM Expert Solution Consulting, not shipped as an Adobe product. See
[reference/studio.md](reference/studio.md) for how it talks to your app.

## 1. Add two tags to the layout

`src/app/layout.tsx`:

```tsx
const sc = scConfig();

export const metadata: Metadata = {
  // which DA site the page's records come from
  other: { 'sc:site': `${sc.org}/${sc.site}` },
};

// in <head>: SC Studio's bridge, inert unless the page is opened inside SC Studio
<script src={sc.bridge} defer />
```

That's all the app needs. Outside SC Studio the bridge returns straight away, so visitors are
unaffected.

## 2. Check the markup

```bash
npm run dev
npm run check:editable
```

```text
ok   http://localhost:3000/
     8 records, 29 fields, site aemxsc/wknd-adventures
ok   http://localhost:3000/adventures/patagonia-w-trek
     1 records, 5 fields, site aemxsc/wknd-adventures
```

It reads the HTML your server sends and reports, per page:

| Error | Means |
|---|---|
| No `sc:site` meta tag, or no `bridge.js` | SC Studio can't connect |
| A field outside any `data-content-path` element | SC Studio can't tell which record it belongs to |
| A field the schema doesn't have | the edit would be refused |
| A record with an unknown model | no schema in `content/schemas` |

Warnings cover records with no marked fields and fields marked with the wrong editing kind.
It exits with 1 on errors, so you can run it in CI against a preview deployment:
`APP_URL=https://<preview>.vercel.app/ npm run check:editable`.

## 3. Open the app in SC Studio

1. Go to `https://da.live/app/aemxsc/sc-studio/studio`.
2. Type `localhost:3000` in the address bar at the top and press Enter.
3. Click a headline. The rail opens that record with **Headline** selected.
4. Type in the headline. The form follows; other places showing the same record update too.
5. Click an image: the rail shows the image card. Pick one from AEM Assets or upload one.
6. **Publish** (top right) → **Preview**, then reload `http://localhost:3000/?tier=preview`.

Editing your own site needs:

- your records in your site (chapter 1's seed script) and `.env.local` pointing at it;
- edit rights on that site in DA;
- once deployed, your app's address in the site's `channels` sheet (chapter 2). `localhost` is
  always allowed.

## What happens to an edit

| Author does | Where it goes | Who sees it |
|---|---|---|
| Types in the app or the rail | saved to the record in DA as they type; the app in SC Studio shows it at once | only the author |
| **Publish → Preview** | preview tier | your app with `?tier=preview` |
| **Publish → Live** | live tier, record reindexed | everyone, within the 60-second cache (chapter 3) |

Your app's code is never touched: SC Studio only writes records.

**Next:** [Chapter 6: Go live and get found](06-go-live.md)
