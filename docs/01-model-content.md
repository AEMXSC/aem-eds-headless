# Chapter 1: Model your content

**Goal:** describe your content once, as JSON Schemas, and get the authoring form, the app's
types and the editing markup from that one file.

**Starts at:** tag `start` · **Ends at:** tag `ch1-end`

New to DA, records or tiers? The README explains them in
[five terms](../README.md#new-to-aem-five-terms).

## Why one file is enough

With Universal Editor you describe a component four times: the Content Fragment model in AEM,
then `component-models.json`, `component-definition.json` and `component-filters.json`, then
`data-aue-*` attributes by hand in every component.

Here, a JSON Schema in your DA site does all of it:

| The schema gives… | …to |
|---|---|
| The form authors fill in | DA's form editor and SC Studio's right rail |
| Field types and required fields | `src/lib/schemas.gen.ts`, so the compiler catches typos |
| Labels and how each field is edited | the markup helpers in chapter 4, and SC Studio |

## 1. Read the two WKND schemas

`content/schemas/wknd-adventure.schema.json`:

```json
{
  "title": "WKND adventure",
  "type": "object",
  "required": ["headline"],
  "properties": {
    "pretitle": { "type": "string", "title": "Tag", "maxLength": 40 },
    "headline": { "type": "string", "title": "Headline", "maxLength": 100 },
    "detail": { "type": "string", "title": "Detail", "maxLength": 400, "x-semantic-type": "long-text" },
    "image": { "type": "string", "title": "Image URL", "pattern": "^https://" },
    "imageAlt": { "type": "string", "title": "Image alt text", "maxLength": 160 }
  }
}
```

(Shortened: the file also has `callToAction`, `ctaUrl`, `layout`, `alert` and `order`.)
`wknd-field-note` is a headline, a body, and an image.

Rules that keep schemas working everywhere:

- **File name = schema name:** lowercase words joined by hyphens (`wknd-field-note.schema.json`).
- **Field names:** letters, digits and `_` (`imageAlt`, not `image-alt`).
- **`title` on every field:** it becomes the label in the form and in SC Studio.
- **Long text:** add `"x-semantic-type": "long-text"`. A blank line in the value starts a new paragraph.
- **Images:** name the field `image`, `heroImage`, `thumbnail`… and give it `"pattern": "^https://"`.
  SC Studio shows these as image cards with AEM Assets and upload.
- **Choices:** use `enum`. Numbers and booleans work too; they are edited in the rail, not inline.

## 2. Generate the types

```bash
npm run schemas
```

This writes `src/lib/schemas.gen.ts`: an interface per schema, and each field's label and
editing kind:

```ts
export interface WkndAdventure {
  /** Headline */
  readonly headline: string;
  /** Detail */
  readonly detail?: string;
  …
}

export const SCHEMAS = {
  "wknd-adventure": {
    title: "WKND adventure",
    fields: {
      headline: { label: "Headline", kind: 'text', required: true },
      detail: { label: "Detail", kind: 'richtext', required: false },
      image: { label: "Image URL", kind: 'media', required: false },
      …
```

Run it again whenever a schema changes. `npm run schemas -- --check` fails when the file is out
of date, for CI.

| Kind | Comes from | Edited in SC Studio |
|---|---|---|
| `text` | a string | inline, one line |
| `richtext` | `x-semantic-type: long-text` | inline, paragraphs |
| `media` | an image field name | image card in the rail (AEM Assets, upload) |
| `enum`, `number`, `boolean` | `enum`, `number`, `boolean` | in the rail |

## 3. (Optional now) Put the model in your own DA site

The app reads the published WKND records on `aemxsc/wknd-adventures` until you change
`.env.local`, so you can skip this until chapter 2. To use your own site:

```bash
npx github:adobe-rnd/da-auth-helper token          # signs you in; saves ~/.aem/da-token.json
SC_ORG=<org> SC_SITE=<site> npm run seed -- --dry-run      # see what it will write
SC_ORG=<org> SC_SITE=<site> npm run seed -- --build-index  # first run only: builds the query index
```

The seed script saves the schemas to `/.da/forms/schemas/`, saves the eight WKND records under
`/wknd-next/adventures` and `/wknd-next/field-notes`, and publishes them.

`--build-index` builds the site's query index, once. After that, publishing a record reindexes
it. Never POST to `query.json` yourself: that rebuilds the whole index.

## Check it works

- `npm run schemas` prints `Wrote src/lib/schemas.gen.ts (2 schemas).`
- `npm test` passes.
- With your own site: the record opens at
  `https://da.live/app/aemsites/sc-editor/form#/<org>/<site>/wknd-next/adventures/patagonia-w-trek`.

**This chapter's changes:** [`start...ch1-end`](https://github.com/AEMXSC/aem-eds-headless/compare/start...ch1-end)

**Next:** [Chapter 2: Author content in Experience Workspace](02-author-content.md)
