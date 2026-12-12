# AGENTS.md

Instructions for AI coding agents (Claude Code, GitHub Copilot, Cursor…) working in this repo,
or using it to make another app editable with AEM Edge Delivery structured content.

## This repo

- Next.js 15 App Router, TypeScript, no runtime dependencies beyond Next and React.
- Content model: `content/schemas/*.schema.json`. After changing one, run `npm run schemas`.
  Never edit `src/lib/schemas.gen.ts` by hand.
- Reads: only through `src/lib/sc.ts`, only on the server (server components, `generateMetadata`,
  `sitemap.ts`). Never fetch records in a client component: crawlers would see an empty page.
- Browser-only React apps (Vite, CRA) follow `docs/react-spa.md` instead: the same `sc.ts` and
  markup, settings passed to `scConfig({...})`, tags in `index.html`. Tell the human that AI
  crawlers won't see the content until reads move to a server or a pre-render step.
- Never POST to `query.json` (it rebuilds the site's index). `npm run seed -- --build-index`
  is the only place that does, once per site.
- Never read, print or commit IMS tokens (`DA_TOKEN`, `~/.aem/da-token.json`).
- Before finishing: `npm test`, `npm run typecheck`, and with the app running,
  `npm run check:editable` and `npm run check:crawlable`.

## Access

Writing to DA needs the human's sign-in. If a step needs access you don't have (a DA token, DA
config rights, a host login), stop and tell the human the exact command to run, e.g.
`npx github:adobe-rnd/da-auth-helper token`. Don't look for other ways in, and don't read
`~/.aem/` yourself: the scripts read the token. See `docs/setup-with-an-agent.md`.

## Task: set up a DA site for this repo

Ask for the DA org and site first, and suggest a sandbox site over production.

1. `npm install`, `npm run schemas`, `npm test`.
2. Ask the human to run `npx github:adobe-rnd/da-auth-helper token` (browser sign-in).
3. `SC_ORG=<org> SC_SITE=<site> npm run seed -- --dry-run`; show the plan; then run it without
   `--dry-run`, adding `--build-index` only if the site has never had its query index built.
4. `SC_ORG=<org> SC_SITE=<site> npm run setup:site`; show the plan; then `-- --apply`.
5. Write `.env.local` with `SC_ORG`, `SC_SITE` (and `SC_ROOT` if not `/wknd-next`).
6. `npm run dev`, then `npm run check:editable` and `npm run check:crawlable`.
   Check: both report no errors; the home page shows the seeded records.
7. Deploying (only when asked): deploy, set the same variables plus `SITE_URL` on the host, then
   `npm run setup:site -- --app-url=<https url> --apply`, and run both checks with `APP_URL=<url>`.

## Task: make an existing Next.js app editable in SC Studio

Follow these steps in order; each has a check.

1. **Schemas.** Put the site's JSON Schemas in `content/schemas/` (same files as
   `/.da/forms/schemas/` in DA). Write them as document schemas (`{ metadata, data }`, as
   Experience Workspace's schema editor saves them), with images on the SDK's shared Image
   (`$ref` …/schemas/shared/image/versions/1.1.0, stored as `{ src, alt }`), rich text as
   `x-semantic-type: rich-text` and dates as `format: date`; see `docs/01-model-content.md`. Copy `scripts/gen-schemas.mjs` and `scripts/lib/schema.mjs`,
   add `"schemas": "node scripts/gen-schemas.mjs"`, run it.
   Check: `src/lib/schemas.gen.ts` exists and `tsc --noEmit` passes.
2. **Reads.** Copy `src/lib/sc.ts`. Replace the app's record fetching with `listRecords`,
   `getRecord` or `getRecordBySlug`, called in server components. Pass `tierOf(searchParams.tier)`.
   Check: the page source contains the record text.
3. **Markup.** In each component that shows a record:
   `const x = editable('<schema>')`, then `{...x.record(rec)}` on the outermost element for that
   record and `{...x.field('<field>')}` on each element holding exactly one field's visible value.
   Long text: `paragraphs(value)` as `<p>`s inside the field element. Images: on the `<img>`, with
   `src` and `alt` from `recordImage(data, tier)`, never from the raw field (it may be `{ src, alt }`
   with a path relative to the site). Don't mark invisible values (URLs, enums, alt text) or rich
   text and dates (SC Studio edits those in the rail).
   Check: `tsc --noEmit` passes (field names are typed).
4. **Studio tags.** In the root layout: `metadata.other['sc:site'] = '<org>/<site>'` and
   `<script src={scConfig().bridge} defer />` in `<head>`.
   Check: `npm run check:editable` reports no errors.
5. **Findability.** A route per citable record, `generateMetadata` from the record, JSON-LD
   rendered on the server (escape with `jsonLd()`), `sitemap.ts` from published records,
   `noindex` when `tier === 'preview'`.
   Check: `npm run check:crawlable` reports every record readable.

## Style

- Match the surrounding code: small modules, comments that explain why, `readonly` types.
- User-facing copy: plain words, active voice; errors say what went wrong and how to fix it.
- Docs live in `docs/`; a chapter's code changes and its doc change together.
