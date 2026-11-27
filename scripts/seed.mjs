#!/usr/bin/env node
/**
 * Puts this repo's content model and WKND records into your own DA site, so you can edit them.
 *
 *   1. Saves each schema in content/schemas to /.da/forms/schemas/<name>.html (DA's form editor
 *      reads schemas from there).
 *   2. Saves each record in content/records/<folder>/*.json to <SC_ROOT>/<folder>/<name>.
 *   3. Previews and publishes each record, which also adds it to the query index.
 *   4. With --build-index only: builds the preview and live query indexes. A site needs this ONCE;
 *      after that, publishing a record reindexes it. Never POST to query.json otherwise.
 *
 * Auth: an Adobe IMS token in DA_TOKEN, or ~/.aem/da-token.json from
 *   npx github:adobe-rnd/da-auth-helper token
 *
 * Usage: SC_ORG=<org> SC_SITE=<site> node scripts/seed.mjs [--dry-run] [--no-publish] [--build-index]
 */
import { readFile, readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORG = process.env.SC_ORG;
const SITE = process.env.SC_SITE;
const SC_ROOT = (process.env.SC_ROOT || '/wknd-next').replace(/\/+$/, '');
const SC_API = (process.env.SC_API || 'https://sc-api.adobeaem.workers.dev').replace(/\/+$/, '');
const DA_ADMIN = 'https://admin.da.live';

const CONTENT = join(dirname(fileURLToPath(import.meta.url)), '../content');
const DRY_RUN = process.argv.includes('--dry-run');
const PUBLISH = !process.argv.includes('--no-publish');
const BUILD_INDEX = process.argv.includes('--build-index');

let failures = 0;

async function loadToken() {
  if (process.env.DA_TOKEN) return process.env.DA_TOKEN;
  try {
    const cached = JSON.parse(await readFile(join(homedir(), '.aem/da-token.json'), 'utf8'));
    const token = cached.access_token || cached.token;
    if (token) return token;
  } catch { /* no cached token: say how to get one below */ }
  throw new Error('No IMS token. Set DA_TOKEN or run: npx github:adobe-rnd/da-auth-helper token');
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function call(label, url, opts) {
  if (DRY_RUN) {
    console.log(`[dry-run] ${opts.method} ${url}  (${label})`);
    return null;
  }
  const resp = await fetch(url, { ...opts, signal: AbortSignal.timeout(30000) });
  const detail = resp.ok ? '' : ` ${resp.headers.get('x-error') || (await resp.text()).slice(0, 200)}`;
  console.log(`${resp.ok ? 'ok  ' : 'FAIL'} ${resp.status} ${label}${detail}`);
  if (resp.status === 401) throw new Error('401 Unauthorized: the IMS token expired. Refresh it and run again.');
  if (!resp.ok) failures += 1;
  return resp;
}

async function saveSchemas(auth) {
  const dir = join(CONTENT, 'schemas');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.schema.json'));
  for (const file of files) {
    const name = basename(file, '.schema.json');
    const json = await readFile(join(dir, file), 'utf8');
    JSON.parse(json); // fail before writing anything if a schema is malformed
    const html = `<body><header></header><main><div><pre><code>${escapeHtml(json.trim())}</code></pre></div></main><footer></footer></body>`;
    const body = new FormData();
    body.append('data', new Blob([html], { type: 'text/html' }));
    await call(`schema ${name}`, `${DA_ADMIN}/source/${ORG}/${SITE}/.da/forms/schemas/${name}.html`, {
      method: 'POST', headers: auth, body,
    });
  }
  return files.map((f) => basename(f, '.schema.json'));
}

async function seedRecords(auth, schemas) {
  const root = join(CONTENT, 'records');
  const folders = (await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  for (const folder of folders) {
    const files = (await readdir(join(root, folder))).filter((f) => f.endsWith('.json'));
    for (const file of files) {
      const doc = JSON.parse(await readFile(join(root, folder, file), 'utf8'));
      if (!schemas.includes(doc?.metadata?.schemaName)) {
        throw new Error(`${folder}/${file}: unknown metadata.schemaName "${doc?.metadata?.schemaName}"`);
      }
      const url = `${SC_API}/source/${ORG}/${SITE}${SC_ROOT}/${folder}/${file}`;
      await call(`save ${folder}/${file}`, url, {
        method: 'PUT', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(doc),
      });
      if (PUBLISH) await call(`publish ${folder}/${file}`, url, { method: 'POST', headers: auth });
    }
  }
}

async function buildIndexes(auth) {
  for (const tier of ['preview', 'live']) {
    await call(`build ${tier} query index`, `${SC_API}/${tier}/${ORG}/${SITE}/query.json`, { method: 'POST', headers: auth });
  }
}

async function main() {
  if (!ORG || !SITE) throw new Error('Set SC_ORG and SC_SITE to your own DA org and site.');
  const auth = { Authorization: `Bearer ${DRY_RUN ? 'dry-run' : await loadToken()}` };
  const schemas = await saveSchemas(auth);
  await seedRecords(auth, schemas);
  if (BUILD_INDEX) await buildIndexes(auth);
  console.log(`\nOpen a record: https://da.live/app/aemsites/sc-editor/form#/${ORG}/${SITE}${SC_ROOT}/adventures/patagonia-w-trek`);
  if (failures) {
    console.error(`${failures} request(s) failed.`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
