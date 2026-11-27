/*
 * What a crawler that doesn't run JavaScript (GPTBot, ClaudeBot, PerplexityBot) can read: the
 * visible text of the HTML the server sent. Pure functions for `npm run check:crawlable`
 * (tests/crawl.test.mjs).
 */

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
};

const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m);

export const normalize = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

/** The text a crawler reads: scripts, styles and tags removed, entities decoded. */
export function visibleText(html) {
  return normalize(decode(html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')));
}

/** Does the page tell crawlers to stay away? (<meta name="robots" content="noindex…">) */
export const isNoindex = (html) => /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html);

/** schema.org types in the page's JSON-LD */
export function jsonLdTypes(html) {
  const types = [];
  for (const [, body] of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(body);
      (Array.isArray(data) ? data : [data]).forEach((d) => d?.['@type'] && types.push(d['@type']));
    } catch { types.push('(invalid JSON)'); }
  }
  return types;
}

/**
 * Which records can a crawler find? pages: [{ url, html }]; records: [{ path, text }].
 * → [{ path, text, foundOn: [url] }]
 */
export function findRecords(pages, records) {
  const readable = pages.filter((p) => !isNoindex(p.html)).map((p) => ({ url: p.url, text: visibleText(p.html) }));
  return records.map((r) => ({
    ...r,
    foundOn: readable.filter((p) => p.text.includes(normalize(r.text))).map((p) => p.url),
  }));
}
