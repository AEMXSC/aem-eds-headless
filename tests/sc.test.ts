import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getRecordBySlug, linkTo, listRecords, tierOf, toRecord, type ScConfig,
} from '../src/lib/sc.ts';

const config: ScConfig = {
  org: 'o', site: 's', root: '/app', tier: 'live', api: 'https://api.test', daSc: 'https://dasc.test', bridge: '',
};
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

test('tier comes from ?tier= or the configured default', () => {
  assert.equal(tierOf('preview', config), 'preview');
  assert.equal(tierOf(['live'], config), 'live');
  assert.equal(tierOf('nonsense', config), 'live');
  assert.equal(tierOf(undefined, { ...config, tier: 'preview' }), 'preview');
});

test('links keep a non-default tier', () => {
  assert.equal(linkTo('/adventures/x', 'live', config), '/adventures/x');
  assert.equal(linkTo('/adventures/x', 'preview', config), '/adventures/x?tier=preview');
  assert.equal(linkTo('/?a=1', 'preview', config), '/?a=1&tier=preview');
});

test('records get slug and title', () => {
  const r = toRecord('wknd-field-note', '/app/field-notes/van-life', { metadata: { title: ' Van life ' }, data: { headline: 'H' } });
  assert.equal(r.slug, 'van-life');
  assert.equal(r.title, 'Van life');
  assert.equal(r.data.headline, 'H');
});

test('lists from the index, re-reads each record, drops unpublished and other folders', async () => {
  const calls: string[] = [];
  globalThis.fetch = (async (url: string) => {
    calls.push(String(url));
    if (String(url).startsWith('https://api.test/live/o/s/query.json')) {
      return json({
        data: [
          { path: '/app/adventures/a', metadata: { schemaName: 'wknd-adventure', title: 'old' }, data: { headline: 'old' } },
          { path: '/app/adventures/gone', metadata: { schemaName: 'wknd-adventure' }, data: {} },
          { path: '/other/adventures/b', metadata: { schemaName: 'wknd-adventure' }, data: {} },
        ],
      });
    }
    if (String(url) === 'https://dasc.test/live/o/s/app/adventures/a') {
      return json({ metadata: { schemaName: 'wknd-adventure', title: 'A' }, data: { headline: 'fresh' } });
    }
    return json({}, 404);
  }) as typeof fetch;
  const list = await listRecords('wknd-adventure', { folder: 'adventures', config });
  assert.deepEqual(list.map((r) => r.data.headline), ['fresh']);
  assert.ok(calls[0].includes('q=schemaName%3Awknd-adventure'));
  assert.ok(!calls.some((c) => c.includes('/other/')));
});

test('slugs are checked before any request', async () => {
  globalThis.fetch = (() => { throw new Error('no request expected'); }) as typeof fetch;
  assert.equal(await getRecordBySlug('wknd-adventure', '../secrets', { folder: 'adventures', config }), null);
});

test('markup attributes come from the schema', async () => {
  const { editable, paragraphs } = await import('../src/lib/sc.ts');
  const a = editable('wknd-adventure');
  assert.deepEqual(a.record({ path: '/app/adventures/x', title: 'X' }), {
    'data-content-path': '/app/adventures/x', 'data-aue-model': 'wknd-adventure', 'data-aue-label': 'X',
  });
  assert.deepEqual(a.field('detail'), { 'data-aue-prop': 'detail', 'data-aue-type': 'richtext', 'data-aue-label': 'Detail' });
  assert.equal(a.field('image')['data-aue-type'], 'media');
  assert.deepEqual(paragraphs('one\n\n two \n\n\n'), ['one', 'two']);
});

test('config can come from passed values (browser apps have no process.env)', async () => {
  const { scConfig } = await import('../src/lib/sc.ts');
  const c = scConfig({ SC_ORG: 'acme', SC_SITE: 'web', SC_ROOT: '/content/' });
  assert.equal(c.org, 'acme');
  assert.equal(c.site, 'web');
  assert.equal(c.root, '/content');
  assert.equal(c.tier, 'live');
});
