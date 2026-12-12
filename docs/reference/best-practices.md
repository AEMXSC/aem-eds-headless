# Best practices checklist

Use this on any app that reads AEM Edge Delivery structured content and is edited in SC Studio.
Each item points to the chapter that explains it.

## Content model

- [ ] One document schema (`{ metadata, data }`) per kind of content; file name = schema name, lowercase with hyphens. [1]
- [ ] Every field has a `title` (it's the label authors see). [1]
- [ ] Long text uses `"x-semantic-type": "long-text"`; images use the shared Image `$ref` (it stores `{ src, alt }`). [1]
- [ ] Rich text (`"rich-text"`) and dates (`"format": "date"`) are edited in the rail, so they are not marked in the page. [1] [4]
- [ ] Required fields are listed in `required`, so the form and the types agree. [1]
- [ ] `npm run schemas` is rerun after every schema change (`--check` in CI). [1]

## Reading content

- [ ] All record reads happen on the server (server components, route handlers, build time). [3]
- [ ] Reads go through one module (`sc.ts`), so the experimental API is isolated. [3]
- [ ] `?tier=preview` is honored and never cached; `live` is cached briefly. [3]
- [ ] Unpublished records (404) are dropped, not shown as errors. [3]
- [ ] Nothing ever POSTs to `query.json` except a one-time index build. [1]

## Markup

- [ ] Every element showing a record has `editable(schema).record(rec)`. [4]
- [ ] Every visible field has `.field(name)` on the element that holds only that value. [4]
- [ ] Long text renders as `<p>`s inside the field element. [4]
- [ ] Images carry `.field('image')` on the `<img>` itself, and `src`/`alt` come from `recordImage()`, never from the raw field. [4]
- [ ] Invisible values (URLs, choices, alt text) are not marked; they're edited in the rail. [4]
- [ ] `npm run check:editable` passes on every page type. [5]

## SC Studio

- [ ] `<meta name="sc:site">` and `bridge.js` are in the layout's `<head>`. [5]
- [ ] Production and preview deployment URLs are in the site's `channels` sheet. [2]
- [ ] Rehearsals use a separate DA site or folder, so practice edits never reach production. [5]

## Getting found

- [ ] One URL per record that should be citable. [4]
- [ ] Title, description, canonical and social image come from the record. [6]
- [ ] Preview pages are `noindex`. [6]
- [ ] JSON-LD with a fitting schema.org type, rendered on the server. [6]
- [ ] `sitemap.xml` lists published records; `robots.txt` points to it. [6]
- [ ] `npm run check:crawlable` passes against the deployed app. [6]

[1]: ../01-model-content.md
[2]: ../02-author-content.md
[3]: ../03-fetch-on-the-server.md
[4]: ../04-render-with-one-helper.md
[5]: ../05-edit-in-context.md
[6]: ../06-go-live.md
