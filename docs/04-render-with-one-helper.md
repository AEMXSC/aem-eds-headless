# Chapter 4: Render with one helper

**Goal:** mark every record and field in your components so SC Studio can find them, without
typing a single attribute by hand. Give every adventure its own page.

**Starts at:** tag `ch3-end` · **Ends at:** tag `ch4-end`

## The markup SC Studio reads

Two attributes, the same ones Universal Editor uses:

| Attribute | Goes on | Value |
|---|---|---|
| `data-content-path` | the element that shows one record | the record's DA path |
| `data-aue-prop` | each element that shows one field of it | the field name |

`editable()` in `src/lib/sc.ts` writes them, plus a label and the editing kind, from the
generated schema module:

```tsx
import { editable, paragraphs, recordImage } from '@/lib/sc';

const a = editable('wknd-adventure');
const image = recordImage(data, tier); // { src, alt }

<article {...a.record(adventure)}>
  <img {...a.field('image')} src={image.src} alt={image.alt} />
  <h3 {...a.field('headline')}>{data.headline}</h3>
  <div {...a.field('detail')}>
    {paragraphs(data.detail).map((p) => <p key={p}>{p}</p>)}
  </div>
</article>
```

renders

```html
<article data-content-path="/wknd-next/adventures/patagonia-w-trek" data-aue-model="wknd-adventure"
         data-aue-label="Patagonia W Trek">
  <img data-aue-prop="image" data-aue-type="media" data-aue-label="Image" src="…" alt="…">
  <h3 data-aue-prop="headline" data-aue-type="text" data-aue-label="Headline">Walk the W Circuit…</h3>
  <div data-aue-prop="detail" data-aue-type="richtext" data-aue-label="Detail"><p>Granite towers…</p></div>
</article>
```

`a.field('hedline')` doesn't compile: the names come from the schema.

## Rules that keep editing reliable

- **One record per element.** Put `record()` on the outermost element that shows that record:
  the card, the list item, the page's `<article>`.
- **One field per element, holding only that field's value.** `<h3 {...a.field('headline')}>`
  wraps the headline text and nothing else, so inline edits replace exactly that text.
- **Long text:** render `paragraphs(value)` as `<p>`s inside the field element. A blank line in
  the record is a new paragraph, and SC Studio's inline editing keeps that shape.
- **Images:** put `field('image')` on the `<img>` itself. SC Studio changes its `src` and `alt` as
  the author picks a new image. **Never put the field's value straight into `src`:** the
  standard Image stores `{ src, alt }`, and an uploaded file's `src` is relative to the site
  (`./media_….webp`), so the browser would load it from your app's host. `recordImage(data, tier)`
  reads either shape (an older model's URL string too), resolves a relative path against the site on
  the tier you are reading, and accepts https only. Use it for `og:image` and JSON-LD as well.
- **Values that aren't visible** (a URL, a layout choice): don't mark them. Don't mark rich text
  either: SC Studio edits it in the rail, because typing in place would drop its formatting. Authors
  edit them in SC Studio's rail after selecting the record.
- **Links:** marking a link's text is fine (`<a href={data.ctaUrl} {...a.field('callToAction')}>`).
  In edit mode SC Studio stops clicks from navigating.
- **The same record in several places:** mark each. SC Studio updates every copy as the author
  types.

## One page per record

`src/app/adventures/[slug]/page.tsx` reads one record by its slug:

```tsx
const adventure = await getAdventure(slug, tierOf(query.tier));
if (!adventure) notFound();
```

A page per record gives each adventure a URL that search engines and AI assistants can cite.

![The Patagonia adventure page at /adventures/patagonia-w-trek: a wide photo, the tag, the headline, the detail text and a Plan this trek button](images/adventure-page.jpg)
`getRecordBySlug` accepts only a slug (`a-z`, `0-9`, `-`), so a URL can't reach other folders.

## Check it works

- `http://localhost:3000/` shows adventure cards and field notes; each card links to
  `/adventures/<slug>`.
- View the source of an adventure page: `data-content-path` and `data-aue-prop` are there.
- `npm run typecheck` passes; misspell a field in `AdventureCard.tsx` and it fails.

**This chapter's changes:** [`ch3-end...ch4-end`](https://github.com/AEMXSC/aem-eds-headless/compare/ch3-end...ch4-end)

**Next:** [Chapter 5: Edit in context with SC Studio](05-edit-in-context.md)
