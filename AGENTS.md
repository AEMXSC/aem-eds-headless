# AGENTS.md

Instructions for AI coding agents (Claude Code, GitHub Copilot, Cursor…) working in this repo,
or using it to make another app editable with AEM Edge Delivery structured content.

## This repo

- Next.js 15 App Router, TypeScript, no runtime dependencies beyond Next and React.
- Content model: `content/schemas/*.schema.json`. After changing one, run `npm run schemas`.
  Never edit `src/lib/schemas.gen.ts` by hand.
- Reads: only through `src/lib/sc.ts`, only on the server (server components, `generateMetadata`,
  `sitemap.ts`). Never fetch records in a client component: crawlers would see an empty page.
- Never POST to `query.json` (it rebuilds the site's index). `npm run seed -- --build-index`
  is the only place that does, once per site.
- Never read, print or commit IMS tokens (`DA_TOKEN`, `~/.aem/da-token.json`).
- Before finishing: `npm test`, `npm run typecheck`, and with the app running,
  `npm run check:editable` and `npm run check:crawlable`.

## Task: make an existing Next.js app editable in SC Studio

Follow these steps in order; each has a check.

1. **Schemas.** Put the site's JSON Schemas in `content/schemas/` (same files as
   `/.da/forms/schemas/` in DA). Copy `scripts/gen-schemas.mjs` and `scripts/lib/schema.mjs`,
   add `"schemas": "node scripts/gen-schemas.mjs"`, run it.
   Check: `src/lib/schemas.gen.ts` exists and `tsc --noEmit` passes.
2. **Reads.** Copy `src/lib/sc.ts`. Replace the app's record fetching with `listRecords`,
   `getRecord` or `getRecordBySlug`, called in server components. Pass `tierOf(searchParams.tier)`.
   Check: the page source contains the record text.
3. **Markup.** In each component that shows a record:
   `const x = editable('<schema>')`, then `{...x.record(rec)}` on the outermost element for that
   record and `{...x.field('<field>')}` on each element holding exactly one field's visible value.
   Long text: `paragraphs(value)` as `<p>`s inside the field element. Images: on the `<img>`.
   Don't mark invisible values (URLs, enums, alt text).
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
