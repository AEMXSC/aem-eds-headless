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
  "properties": {
    "metadata": { "title": "Metadata", "$ref": "https://headless.adobe.net/schemas/shared/metadata/versions/1.0.0" },
    "data": {
      "title": "Adventure",
      "type": "object",
      "required": ["headline"],
      "properties": {
        "pretitle": { "type": "string", "title": "Tag", "maxLength": 40 },
        "headline": { "type": "string", "title": "Headline", "maxLength": 100 },
        "detail": { "type": "string", "title": "Detail", "maxLength": 400, "x-semantic-type": "long-text" },
        "image": { "$ref": "https://headless.adobe.net/schemas/shared/image/versions/1.1.0", "title": "Image" }
      }
    }
  },
  "required": ["metadata", "data"],
  "additionalProperties": false
}
```

(Shortened: the file also has `$schema`, and `data` also has `callToAction`, `ctaUrl`, `layout`,
`alert` and `order`.) `wknd-field-note` is a headline, a body, and an image.

This is a **document schema**: the root describes the whole stored file, `{ metadata, data }`,
and `data` holds the fields authors edit. It is the format Experience Workspace's schema editor
saves and the SC SDK (`@adobe/da-sc-sdk`, 0.9) checks. A schema with the fields at the root
still works, but the SDK warns about it. The generator reads either.

Rules that keep schemas working everywhere:

- **File name = schema name:** lowercase words joined by hyphens (`wknd-field-note.schema.json`).
- **Field names:** start with a letter, then letters, digits and `-` (`heroImage`, `hero-image`).
- **`title` on every field:** it becomes the label in the form and in SC Studio.
- **Long text:** add `"x-semantic-type": "long-text"`. A blank line in the value starts a new paragraph.
- **Formatted text:** `"x-semantic-type": "rich-text"` stores a small HTML subset (bold, links, lists).
  Authors edit it in SC Studio's rail, not in place, so don't mark it in the page (chapter 4); render
  it with `dangerouslySetInnerHTML` only because the SDK sanitizes it on write and read.
- **Images:** reference the SDK's shared Image,
  `{ "$ref": "https://headless.adobe.net/schemas/shared/image/versions/1.1.0", "title": "Image" }`.
  The record stores `{ "src", "alt" }`, so there is no separate alt field. Authors pick the file
  with AEM Assets or upload, in SC Studio and in Experience Workspace's form. Only `title`,
  `description`, `readOnly`, `default` and `required` may sit next to the `$ref`.
  Use `file` the same way for other assets. An older model that stores the URL as a string
  still works: chapter 4's `recordImage()` reads both.
- **Dates:** `"format": "date"` (also `time`, `date-time`) gives authors a date picker and stores
  `YYYY-MM-DD`. A `date-time` is UTC, `YYYY-MM-DDTHH:MM:00Z`.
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
  /** Image */
  readonly image?: { readonly src: string; readonly alt?: string };
  …
}

export const SCHEMAS = {
  "wknd-adventure": {
    title: "WKND adventure",
    fields: {
      headline: { label: "Headline", kind: 'text', required: true },
      detail: { label: "Detail", kind: 'richtext', required: false },
      image: { label: "Image", kind: 'media', required: false },
      …
```

Run it again whenever a schema changes. `npm run schemas -- --check` fails when the file is out
of date, for CI.

| Kind | Comes from | Edited in SC Studio |
|---|---|---|
| `text` | a string | inline, one line |
| `richtext` | `x-semantic-type: long-text` | inline, paragraphs |
| `media` | the shared Image (or an image field name) | image card in the rail (AEM Assets, upload) |
| `enum`, `number`, `boolean` | `enum`, `number`, `boolean` | in the rail |
| `date` | `format`: `date`, `time`, `date-time` | in the rail |
| `html` | `x-semantic-type: rich-text` | in the rail only |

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
