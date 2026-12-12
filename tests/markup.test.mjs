import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attributes, checkMarkup, scanMarkup } from '../scripts/lib/markup.mjs';

const schemas = {
  'wknd-adventure': {
    type: 'object',
    properties: {
      headline: { type: 'string' },
      detail: { type: 'string', 'x-semantic-type': 'long-text' },
      image: { type: 'string' },
    },
  },
};

const head = '<head><meta name="sc:site" content="o/s"/><script src="https://x/bridge.js" defer=""></script></head>';

test('attributes: quotes, bare values, entities', () => {
  assert.deepEqual(attributes(' a="1" b=\'two\' c=3 d data-x="&quot;q&quot; &amp;"'), {
    a: '1', b: 'two', c: '3', d: '', 'data-x': '"q" &',
  });
});

test('fields belong to the nearest record; void elements do not nest', () => {
  const scan = scanMarkup(`${head}<body>
    <article data-content-path="/a/x" data-aue-model="wknd-adventure">
      <img data-aue-prop="image" data-aue-type="media" src="i.jpg">
      <h3 data-aue-prop="headline">H</h3>
    </article>
    <p data-aue-prop="headline">orphan</p>
    <script>const s = '<div data-aue-prop="nope">';</script>
  </body>`);
  assert.equal(scan.site, 'o/s');
  assert.equal(scan.bridge, true);
  assert.deepEqual(scan.records[0].fields.map((f) => f.prop), ['image', 'headline']);
  assert.deepEqual(scan.orphans.map((f) => f.prop), ['headline']);
});

test('reports what breaks editing', () => {
  const scan = scanMarkup(`<body>
    <article data-content-path="/a/x" data-aue-model="wknd-adventure">
      <h3 data-aue-prop="hedline">H</h3>
      <div data-aue-prop="detail" data-aue-type="text">D</div>
    </article>
    <section data-content-path="/a/y" data-aue-model="unknown-model"></section>
  </body>`);
  const { errors, warnings } = checkMarkup(scan, schemas, 'o/s');
  assert.ok(errors.some((e) => /sc:site/.test(e)));
  assert.ok(errors.some((e) => /bridge\.js/.test(e)));
  assert.ok(errors.some((e) => /"hedline" isn't a field/.test(e)));
  assert.ok(errors.some((e) => /no schema named "unknown-model"/.test(e)));
  assert.ok(warnings.some((w) => /"detail" is marked "text" but the schema makes it "richtext"/.test(w)));
});

test('a clean page has no errors', () => {
  const scan = scanMarkup(`${head}<body><li data-content-path="/a/x" data-aue-model="wknd-adventure">
    <h3 data-aue-prop="headline" data-aue-type="text">H</h3></li></body>`);
  assert.deepEqual(checkMarkup(scan, schemas, 'o/s'), { errors: [], warnings: [] });
});

test('a document schema is read for its data fields; rich text is not marked', () => {
  const doc = {
    'wknd-adventure': {
      type: 'object',
      properties: {
        metadata: { $ref: 'https://headless.adobe.net/schemas/shared/metadata/versions/1.0.0' },
        data: { type: 'object', properties: { headline: { type: 'string' }, body: { type: 'string', 'x-semantic-type': 'rich-text' } } },
      },
    },
  };
  const scan = scanMarkup(`${head}<body><article data-content-path="/a/x" data-aue-model="wknd-adventure">
    <h3 data-aue-prop="headline" data-aue-type="text">H</h3><div data-aue-prop="body" data-aue-type="richtext">B</div></article></body>`);
  const { errors, warnings } = checkMarkup(scan, doc, 'o/s');
  assert.deepEqual(errors, []);
  assert.match(warnings.join('\n'), /"body" is rich text\. Don't mark it/);
});
