# aem-eds-headless

Build a **Next.js** app on **AEM Edge Delivery Services structured content**, and let authors
edit it in context, the way Universal Editor works for Content Fragments.

- **Authors** edit records in Experience Workspace: in a form, or right inside your running app
  with SC Studio (click a headline and type).
- **Developers** add one file and two tags to their app. The JSON Schema in DA is the only
  content model; types and editing markup come from it.
- **Visitors, search engines and AI assistants** get server-rendered pages with the content in
  the HTML, structured data and a sitemap.

This repo is a step-by-step tutorial (six chapters, each ending at a git tag) and a reference
app you can copy from. It uses the WKND sample content, like Adobe's AEM Headless tutorials.

**Live app:** https://aem-eds-headless.vercel.app (the end of chapter 6, deployed on Vercel).

![The tutorial app open in SC Studio: the Patagonia card's headline is selected in the app, and the rail on the right shows the record's form with Headline highlighted](docs/images/studio-select.jpg)

**Using a coding agent?** Point it at this repo and give it access first:
[Set it up with a coding agent](docs/setup-with-an-agent.md).
**Browser-only React app (Vite, Create React App)?** It can be edited the same way:
[Already have a browser-only React app?](docs/react-spa.md)

## New to AEM? Five terms

| Term | What it is |
|---|---|
| **DA** (Document Authoring) | Adobe's content store for AEM Edge Delivery sites, at `da.live`. Content lives in an *org* and a *site*, like `aemxsc/wknd-adventures`. |
| **Experience Workspace** | The authoring app on `da.live` where people edit, preview and publish. |
| **Record** | One piece of structured content (one adventure, one field note): JSON fields in DA, shaped by a schema. |
| **Schema** | A JSON Schema in the DA site that defines a record's fields. Authors get a form from it; your app gets types. |
| **Tier** | Which version of a record you read: `preview` (previewed by an author) or `live` (published). |

**SC Studio** is the in-context editor authors use with your app (chapter 5), and **Edge
Delivery Services** is the AEM delivery platform DA sites run on.

> **Status:** a reference pattern from AEM Expert Solution Consulting. The Structured Content
> API it reads (`sc-api`, `da-sc`) is an experimental Adobe worker, and SC Studio is an XSC tool,
> not a shipped Adobe product. Both are isolated (`src/lib/sc.ts`, two tags in the layout) so
> they can be swapped as the product APIs evolve.

## Quickstart (10 minutes)

Needs Node.js 22.18 or newer.

```bash
git clone https://github.com/AEMXSC/aem-eds-headless.git
cd aem-eds-headless
npm install
npm run dev
```

### See it (anyone, 2 minutes)

Open `http://localhost:3000/`: five adventures and three field notes, read from published
records on the shared `aemxsc/wknd-adventures` site. No account needed.

![The WKND Adventures home page with adventure cards](docs/images/app-home.jpg)

### Edit it (needs your own DA site)

Editing writes to a DA site, so you need one you can edit:

1. **Get a site.** Create one at `https://da.live/start`, or ask your AEM admin for an org and
   site to practice in.
2. **Put the WKND model and records in it:**
   [chapter 1, step 3](docs/01-model-content.md#3-optional-now-put-the-model-in-your-own-da-site),
   then set `SC_ORG` and `SC_SITE` in `.env.local` (see `.env.example`) and restart `npm run dev`.
3. **Edit in place:** open `https://da.live/app/aemxsc/sc-studio/studio`, type `localhost:3000`
   in the address bar, press Enter, click a headline and type.

(Members of the `aemxsc` DA org can skip steps 1 and 2 and edit the shared site.)

## The tutorial

| Chapter | You will | Ends at |
|---|---|---|
| [1. Model your content](docs/01-model-content.md) | Write JSON Schemas, generate types, seed your DA site | `ch1-end` |
| [2. Author content in Experience Workspace](docs/02-author-content.md) | Edit, preview and publish records; list your app in `channels` | `ch2-end` |
| [3. Fetch records on the server](docs/03-fetch-on-the-server.md) | Read records in server components with `sc.ts`; tiers and caching | `ch3-end` |
| [4. Render with one helper](docs/04-render-with-one-helper.md) | Mark records and fields with `editable()`; a page per record | `ch4-end` |
| [5. Edit in context with SC Studio](docs/05-edit-in-context.md) | Add two tags, run `check:editable`, edit in place | `ch5-end` |
| [6. Go live and get found](docs/06-go-live.md) | Metadata, JSON-LD, sitemap; prove it with `check:crawlable`; deploy | `ch6-end` |

Start from any chapter: `git checkout ch3-end`. Compare your work with a chapter's end:
`git diff ch4-end`. Each chapter ends with a link to exactly what it changed on GitHub.

Reference: [Best practices checklist](docs/reference/best-practices.md) ·
[SC Studio and your app](docs/reference/studio.md) ·
[Set it up with a coding agent](docs/setup-with-an-agent.md) ·
[Browser-only React apps](docs/react-spa.md)

## What's different from the Universal Editor tutorial

| | Universal Editor + Content Fragments | This repo |
|---|---|---|
| Content model | a CF model in AEM, plus `component-models.json`, `component-definition.json`, `component-filters.json` | one JSON Schema in DA |
| Editing markup | `data-aue-*` typed by hand | `editable()` writes it from the schema; a wrong field name doesn't compile |
| Checking the markup | in the editor, by hand | `npm run check:editable`, in CI |
| AI and search readability | not covered | server rendering, JSON-LD, sitemap, and `npm run check:crawlable` |
| Coding agents | not covered | [`AGENTS.md`](AGENTS.md): "make this app editable" is a repeatable prompt |

## Use it in your own Next.js app

Copy these, then follow chapters 4 to 6:

| File | What it is |
|---|---|
| `src/lib/sc.ts` | reads records (server-side) and writes the editing markup; no dependencies |
| `scripts/gen-schemas.mjs`, `scripts/lib/schema.mjs` | generate `src/lib/schemas.gen.ts` from your schemas |
| `scripts/check-editable.mjs`, `scripts/check-crawlable.mjs`, `scripts/lib/*.mjs` | the two checks |
| `content/schemas/*.schema.json` | your schemas (the same files you save in DA) |

Add the two tags from [chapter 5](docs/05-edit-in-context.md#1-add-two-tags-to-the-layout) to
your layout.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run schemas` | regenerate `src/lib/schemas.gen.ts` (`-- --check` for CI) |
| `npm run seed` | put the schemas and WKND records into your DA site (`SC_ORG`, `SC_SITE`) |
| `npm run setup:site` | add the `editor.path` and `channels` config rows (dry run; `-- --apply` saves) |
| `npm run check:editable` | check the editing markup on the running app (`APP_URL`) |
| `npm run check:crawlable` | check every published record is readable without JavaScript (`APP_URL`) |
| `npm test` / `npm run typecheck` | unit tests / TypeScript |

## Repo layout

```text
content/schemas/     JSON Schemas (the content model)
content/records/     WKND sample records, for npm run seed
src/lib/sc.ts        reads records; editable() markup
src/lib/schemas.gen.ts  generated: types, labels, editing kinds
src/lib/content.ts   the app's queries
src/lib/site.ts      site URL, descriptions, JSON-LD helper
src/app/             pages, sitemap, robots
src/components/      AdventureCard, FieldNoteItem
scripts/             generator, seed, checks
docs/                the tutorial and reference
```

## Related

- [AEMXSC/sc-studio](https://github.com/AEMXSC/sc-studio): SC Studio, the in-context editor.
- [AEMXSC/wknd-next](https://github.com/AEMXSC/wknd-next): the full WKND demo, with Content
  Fragment and structured content modes, personas and live trail alerts.
- [AEM Headless OpenAPI tutorial](https://experienceleague.adobe.com/en/docs/experience-manager-learn/getting-started-with-aem-headless/open-api/basic/5-universal-editor):
  the Content Fragment + Universal Editor counterpart.

## License

Apache License 2.0. See [LICENSE](LICENSE).
