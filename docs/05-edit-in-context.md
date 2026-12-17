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
// and da.live's form preview (public/da-preview.js), inert unless the page is opened inside da.live
<script type="module" src="/da-preview.js" />
```

That's all the app needs. Outside SC Studio and da.live both scripts return straight away, so
visitors are unaffected.

The second script lets the da.live form editor show the author's unsaved record in its Preview
and Split views, without SC Studio. It trusts only `https://da.live`, answers its `sc:connect`
with `sc:page { site }`, and puts each `sc:draft { org, site, path, data }` of this page's site into
the fields of the record with that `data-content-path`, the same way the bridge does. The bridge
ignores da.live and the script ignores SC Studio, so the two don't interfere. To preview in
da.live, add the app's URL as a channel in the site's `channels` sheet.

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

**Open it.** Go to `https://da.live/app/aemxsc/sc-studio/studio`, type `localhost:3000` in the
address bar at the top left and press Enter. SC Studio opens your app in Edit mode; the rail on
the right waits for a selection.

![SC Studio with the tutorial app open: the address bar shows localhost:3000, the app fills the canvas, and the rail says Nothing selected](images/studio-open.jpg)

**Select a field.** Click the Patagonia headline. SC Studio outlines the record, labels the field
(**Headline**, from the schema's `title`), and the rail opens the record with that field
highlighted. The breadcrumb shows the record's title, **Patagonia W Trek**.

![The Patagonia card outlined with a Headline label in the app, and the rail showing the record's form with Headline highlighted](images/studio-select.jpg)

**Type in place.** The headline is now editable right in the app. Type ` this autumn`: the form
field follows as you type, and the record saves to DA. Every other place on the page that shows
this record updates too. **Esc** puts the text back; undo and redo are top left.

![The headline in the app reads "Walk the W Circuit in Torres del Paine this autumn", and the Headline field in the rail shows the same text](images/studio-inline.jpg)

**Change an image.** Click the photo. The rail shows the image card (thumbnail and file name):
click it to open AEM Assets (Content Advisor) where the image lives, or ✕ and **+ Add** to upload
one from your computer. The app's `<img>` changes as soon as you pick.

![The Patagonia photo selected in the app with an Image URL label, and the rail's image card showing the trekking-adventure.jpg thumbnail](images/studio-image.jpg)

**Publish.** **Publish** (top right) lists the records on the page that changed. Pick **Preview**
or **Live** and publish. Then reload `http://localhost:3000/?tier=preview` (or the live app) to
see it outside SC Studio.

![The Publish dialog with Preview and Live destinations, Live selected, and 1 item to publish](images/studio-publish.png)

**▶ Preview mode** (next to the pencil) hides the rail and lets clicks through, so you can use the
app as visitors do. The device button switches between desktop, tablet and phone widths.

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

**This chapter's changes:** [`ch4-end...ch5-end`](https://github.com/AEMXSC/aem-eds-headless/compare/ch4-end...ch5-end)

**Next:** [Chapter 6: Go live and get found](06-go-live.md)
