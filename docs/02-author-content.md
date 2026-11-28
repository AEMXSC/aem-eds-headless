# Chapter 2: Author content in Experience Workspace

**Goal:** edit a record, preview it, publish it, and know which version your app will read.

**Starts at:** tag `ch1-end` · **Ends at:** tag `ch2-end` (no code changes in this chapter)

You need your own DA site for this chapter: run the seed script from
[chapter 1](01-model-content.md#3-optional-now-put-the-model-in-your-own-da-site) first. If you
only want to see the app, read along and use the shared `aemxsc/wknd-adventures` records.

## 1. Open records in the form editor

Records are JSON documents in DA, one per piece of content. To open them in a form built from
their schema, add one row to your **org** config (`https://da.live/config#/<org>/`), sheet `data`:

| key | value |
|---|---|
| `editor.path` | `/<org>/<site>/wknd-next=https://da.live/app/aemsites/sc-editor/form#` |

Or let the setup script add it (it shows the change first, and saves only with `--apply`):

```bash
SC_ORG=<org> SC_SITE=<site> npm run setup:site            # dry run
SC_ORG=<org> SC_SITE=<site> npm run setup:site -- --apply
```

Use `--editor=studio` to open records in SC Studio instead of the form editor.

Now clicking a record in `https://da.live/#/<org>/<site>/wknd-next/adventures` opens the form.
The form is the schema: labels, required fields, length limits and choices all come from it.

![The Patagonia W Trek record as a form: Tag, Headline (required), Detail, Call to action, Booking URL, an image card, Image alt text and Layout](images/record-form.jpg)

*The same record form, shown here in SC Studio's rail (chapter 5). DA's form editor shows the
same fields from the same schema.*

## 2. Edit, preview, publish

1. Change the **Headline** of `patagonia-w-trek` and wait for the form to save.
2. **Preview** puts the change on the preview tier.
3. **Publish** puts it on the live tier, and reindexes the record.

| Action | Where the change lives | Read by the app with |
|---|---|---|
| Typing in the form | DA source (saved as you type) | nothing yet |
| **Preview** | preview tier | `?tier=preview` |
| **Publish** | live tier, record reindexed | the default (`SC_TIER=live`) |

## 3. See what the app will read

The Structured Content API serves both tiers. Try them in a browser:

```text
https://sc-api.adobeaem.workers.dev/live/<org>/<site>/query.json?q=schemaName:wknd-adventure
https://da-sc.adobeaem.workers.dev/preview/<org>/<site>/wknd-next/adventures/patagonia-w-trek
```

- **`query.json`** lists a schema's records (the query index). It can lag a publish briefly.
- **`da-sc`** returns one record exactly as published (or previewed), straight away. A 404
  means the record isn't published on that tier.

The app uses both (chapter 3): the index to find records, `da-sc` for each record's current copy.

## 4. List the app in the site's channels

SC Studio (chapter 5) only edits apps the site lists. Add a sheet named `channels` to your
**site** config (`https://da.live/config#/<org>/<site>/`) with your app's address:

| title | url |
|---|---|
| WKND app | `https://your-app.vercel.app/` |

`localhost` is always allowed, so you can skip this until you deploy. Then:
`npm run setup:site -- --app-url=https://your-app.vercel.app --title="WKND app" --apply`.

> **If your site already has a `previews` sheet, add the row there instead** (columns `schema`,
> `label`, `url`, `device`; `url` may use `{slug}`, `{path}` and `{tier}`). SC Studio reads
> `channels` first and only falls back to `previews`, so creating a `channels` sheet next to an
> existing `previews` one hides every previews row. `setup:site` follows the same rule.

## Check it works

- The form editor opens a WKND record.
- After **Publish**, `da-sc .../live/...` shows your new headline.

**This chapter's changes:** [`ch1-end...ch2-end`](https://github.com/AEMXSC/aem-eds-headless/compare/ch1-end...ch2-end)

**Next:** [Chapter 3: Fetch records on the server](03-fetch-on-the-server.md)
