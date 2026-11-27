#!/usr/bin/env node
/**
 * Checks that pages are editable in SC Studio: the sc:site meta tag and bridge.js are there,
 * every marked field sits inside a record, and every field exists in its record's schema.
 * It reads the HTML the server sends, the same way SC Studio and crawlers first see the page.
 *
 *   npm run check:editable                         the home page and its first adventure
 *                                                  (APP_URL, default http://localhost:3000/)
 *   npm run check:editable -- <url> [<url>…]       specific pages
 *
 * Exits with 1 when there are errors, so it can run in CI against a preview deployment.
 */
import { readFile, readdir } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkMarkup, scanMarkup } from './lib/markup.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

async function loadSchemas() {
  const dir = join(ROOT, 'content/schemas');
  const schemas = {};
  for (const file of (await readdir(dir)).filter((f) => f.endsWith('.schema.json'))) {
    schemas[basename(file, '.schema.json')] = JSON.parse(await readFile(join(dir, file), 'utf8'));
  }
  return schemas;
}

async function fetchHtml(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${url} returned HTTP ${res.status}`);
  return res.text();
}

async function defaultPages() {
  const home = process.env.APP_URL || 'http://localhost:3000/';
  const html = await fetchHtml(home);
  const first = /href="(\/adventures\/[a-z0-9-]+)"/.exec(html)?.[1];
  return first ? [home, new URL(first, home).href] : [home];
}

async function main() {
  const schemas = await loadSchemas();
  const site = process.env.SC_ORG && process.env.SC_SITE ? `${process.env.SC_ORG}/${process.env.SC_SITE}` : undefined;
  const urls = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const pages = urls.length ? urls : await defaultPages();
  let errorCount = 0;
  for (const url of pages) {
    const scan = scanMarkup(await fetchHtml(url));
    const { errors, warnings } = checkMarkup(scan, schemas, site);
    const fields = scan.records.reduce((n, r) => n + r.fields.length, 0);
    console.log(`\n${errors.length ? 'FAIL' : 'ok  '} ${url}`);
    console.log(`     ${scan.records.length} records, ${fields} fields, site ${scan.site ?? '(none)'}`);
    errors.forEach((e) => console.log(`     error: ${e}`));
    warnings.forEach((w) => console.log(`     warning: ${w}`));
    errorCount += errors.length;
  }
  if (errorCount) {
    console.error(`\n${errorCount} error(s).`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error.message.includes('fetch failed') ? `${error.message}: is the app running (npm run dev)?` : error.message);
  process.exitCode = 1;
});
