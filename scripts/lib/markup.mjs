/*
 * Reads the editing markup out of a page's HTML (as the server sent it) and checks it against
 * the schemas: what `npm run check:editable` reports. Pure functions, no DOM library, so it runs
 * anywhere Node does (tests/markup.test.mjs).
 */
import { dataSchema, editKind } from './schema.mjs';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const TAG = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
const ATTR = /([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function attributes(source) {
  const out = {};
  for (const [, name, dq, sq, bare] of source.matchAll(ATTR)) {
    out[name.toLowerCase()] = decode(dq ?? sq ?? bare ?? '');
  }
  return out;
}

/**
 * → { site, bridge, records: [{ path, model, label, fields: [{ prop, type }] }], orphans: [{ prop }] }
 * A field belongs to the nearest enclosing record.
 */
export function scanMarkup(html) {
  const clean = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b([^>]*)>[\s\S]*?<\/\1>/gi, (m, tag, attrs) => `<${tag}${attrs}></${tag}>`);
  const result = { site: null, bridge: false, records: [], orphans: [] };
  const stack = []; // { tag, record }
  for (const [, closing, rawTag, rawAttrs] of clean.matchAll(TAG)) {
    const tag = rawTag.toLowerCase();
    if (closing) {
      const at = stack.map((s) => s.tag).lastIndexOf(tag);
      if (at >= 0) stack.length = at;
      continue;
    }
    const attrs = attributes(rawAttrs);
    if (tag === 'meta' && attrs.name === 'sc:site') result.site = attrs.content || '';
    if (tag === 'script' && /\/bridge\.js(\?|$)/.test(attrs.src || '')) result.bridge = true;
    const current = [...stack].reverse().find((s) => s.record)?.record;
    let record = null;
    if (attrs['data-content-path'] !== undefined) {
      record = {
        path: attrs['data-content-path'], model: attrs['data-aue-model'] || null, label: attrs['data-aue-label'] || null, fields: [],
      };
      result.records.push(record);
    }
    if (attrs['data-aue-prop'] !== undefined) {
      const field = { prop: attrs['data-aue-prop'], type: attrs['data-aue-type'] || 'text' };
      // a field on the record element itself belongs to that record
      const owner = record || current;
      if (owner) owner.fields.push(field);
      else result.orphans.push(field);
    }
    if (!VOID.has(tag) && !/\/\s*$/.test(rawAttrs)) stack.push({ tag, record });
  }
  return result;
}

/**
 * Problems in a scanned page. errors break editing; warnings are worth a look.
 * @param scan from scanMarkup
 * @param schemas { schemaName: jsonSchema }
 * @param expectedSite 'org/site', when known
 */
export function checkMarkup(scan, schemas, expectedSite) {
  const errors = [];
  const warnings = [];
  if (!scan.site) errors.push('No <meta name="sc:site">: SC Studio can\'t tell which DA site the records come from.');
  else if (expectedSite && scan.site !== expectedSite) warnings.push(`sc:site is "${scan.site}", expected "${expectedSite}".`);
  if (!scan.bridge) errors.push('No bridge.js script: SC Studio can\'t select or edit anything on this page.');
  scan.orphans.forEach((f) => errors.push(`Field "${f.prop}" is outside any data-content-path element, so SC Studio can't tell which record it belongs to.`));
  scan.records.forEach((r) => {
    const where = `${r.path}${r.model ? ` (${r.model})` : ''}`;
    if (!r.path.startsWith('/')) errors.push(`${where}: data-content-path must be the record's DA path, starting with "/".`);
    if (!r.model) {
      warnings.push(`${where}: no data-aue-model, so its fields can't be checked. Use editable().record().`);
      return;
    }
    const schema = schemas[r.model];
    if (!schema) {
      errors.push(`${where}: no schema named "${r.model}" in content/schemas.`);
      return;
    }
    if (!r.fields.length) warnings.push(`${where}: no fields are marked, so it can only be edited in the rail.`);
    r.fields.forEach((f) => {
      const prop = dataSchema(schema).properties?.[f.prop];
      if (!prop) {
        errors.push(`${where}: "${f.prop}" isn't a field of ${r.model}.`);
        return;
      }
      const kind = editKind(f.prop, prop);
      if (kind === 'html') {
        warnings.push(`${where}: "${f.prop}" is rich text. Don't mark it: SC Studio edits rich text in the rail, and editing it in place would drop its formatting.`);
        return;
      }
      if (f.type !== kind) warnings.push(`${where}: "${f.prop}" is marked "${f.type}" but the schema makes it "${kind}".`);
    });
  });
  return { errors, warnings };
}
