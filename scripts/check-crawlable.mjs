#!/usr/bin/env node
/**
 * Checks that AI crawlers can read your content. It fetches your pages the way GPTBot does
 * (no JavaScript), then checks that every published record's headline is in the HTML of at
 * least one indexable page. The page list comes from your sitemap.
 *
 *   npm run check:crawlable                     APP_URL (default http://localhost:3000/)
 *   APP_URL=https://your-app.vercel.app/ npm run check:crawlable
 *
 * Exits with 1 when a record can't be found, so it can run in CI after a deploy.
 */
import { listRecords, scConfig } from '../src/lib/sc.ts';
import { findRecords, isNoindex, jsonLdTypes } from './lib/crawl.mjs';

const APP = new URL(process.env.APP_URL || 'http://localhost:3000/');
const USER_AGENT = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)';
// the field each schema's record must show, as a crawler would quote it
const HEADLINE = { 'wknd-adventure': 'headline', 'wknd-field-note': 'headline' };

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(20000) });
  return { status: res.status, html: await res.text() };
}

async function pagesFromSitemap() {
  const { status, html } = await get(new URL('/sitemap.xml', APP));
  if (status !== 200) throw new Error(`No sitemap at ${new URL('/sitemap.xml', APP)} (HTTP ${status}).`);
  // the sitemap holds production URLs; fetch the same paths on the app under test
  return [...html.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => new URL(new URL(loc).pathname, APP).href);
}

async function main() {
  const config = scConfig();
  const urls = await pagesFromSitemap();
  const pages = [];
  for (const url of urls) {
    const { status, html } = await get(url);
    pages.push({ url, html });
    const types = jsonLdTypes(html);
    console.log(`${status === 200 ? 'ok  ' : 'FAIL'} ${status} ${url}${isNoindex(html) ? '  (noindex)' : ''}${types.length ? `  JSON-LD: ${types.join(', ')}` : ''}`);
  }
  const records = [];
  for (const [schema, field] of Object.entries(HEADLINE)) {
    for (const r of await listRecords(schema, { tier: 'live', config })) {
      const text = r.data[field];
      if (typeof text === 'string' && text.trim()) records.push({ path: r.path, text });
    }
  }
  const found = findRecords(pages, records);
  const missing = found.filter((r) => !r.foundOn.length);
  console.log(`\n${found.length - missing.length} of ${found.length} published records are readable without JavaScript.`);
  missing.forEach((r) => console.log(`  missing: ${r.path}  "${r.text}"`));
  if (missing.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message.includes('fetch failed') ? `${error.message}: is the app running at ${APP.href}?` : error.message);
  process.exitCode = 1;
});
