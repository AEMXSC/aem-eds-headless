import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dataSchema, editKind, tsType, typeName, checkSchema, generate,
} from '../scripts/lib/schema.mjs';

test('edit kinds follow what SC Studio edits inline', () => {
  assert.equal(editKind('headline', { type: 'string' }), 'text');
  assert.equal(editKind('detail', { type: 'string', 'x-semantic-type': 'long-text' }), 'richtext');
  assert.equal(editKind('image', { type: 'string' }), 'media');
  assert.equal(editKind('heroImage', { type: 'string' }), 'media');
  assert.equal(editKind('imageAlt', { type: 'string' }), 'text');
  assert.equal(editKind('layout', { type: 'string', enum: ['a', 'b'] }), 'enum');
  assert.equal(editKind('order', { type: 'number' }), 'number');
  assert.equal(editKind('featured', { type: 'boolean' }), 'boolean');
});

test('TypeScript types', () => {
  assert.equal(tsType({ type: 'string' }), 'string');
  assert.equal(tsType({ $ref: 'https://headless.adobe.net/schemas/shared/image/versions/1.1.0' }), '{ readonly src: string; readonly alt?: string }', 'the shared Image');
  assert.equal(editKind('photo', { $ref: 'https://headless.adobe.net/schemas/shared/image/versions/1.1.0' }), 'media');
  assert.equal(tsType({ type: 'string', enum: ['standard', 'featured'] }), '"standard" | "featured"');
  assert.equal(tsType({ type: 'integer' }), 'number');
  assert.equal(tsType({ type: 'array', items: { type: 'string' } }), 'ReadonlyArray<string>');
  assert.equal(tsType({}), 'unknown');
  assert.equal(typeName('wknd-field-note'), 'WkndFieldNote');
});

test('bad schemas fail with a reason', () => {
  assert.throws(() => checkSchema('Bad Name', { type: 'object', properties: {} }), /lowercase words/);
  assert.throws(() => checkSchema('ok', { type: 'string' }), /object with "properties"/);
  assert.throws(() => checkSchema('ok', { type: 'object', properties: { '1st': {} } }), /can't be a field name/);
  assert.throws(() => checkSchema('ok', { type: 'object', properties: { 'has space': {} } }), /can't be a field name/);
});

test('generates types, labels and kinds', () => {
  const source = generate({
    'wknd-note': {
      title: 'Note',
      type: 'object',
      required: ['headline'],
      properties: {
        headline: { type: 'string', title: 'Headline' },
        body: { type: 'string', title: 'Body', 'x-semantic-type': 'long-text' },
        image: { type: 'string' },
      },
    },
  });
  assert.match(source, /export interface WkndNote \{/);
  assert.match(source, /readonly headline: string;/);
  assert.match(source, /readonly body\?: string;/);
  assert.match(source, /"wknd-note": WkndNote;/);
  assert.match(source, /headline: \{ label: "Headline", kind: 'text', required: true \}/);
  assert.match(source, /body: \{ label: "Body", kind: 'richtext', required: false \}/);
  assert.match(source, /image: \{ label: "image", kind: 'media', required: false \}/);
});

const DOCUMENT = {
  title: 'Note',
  type: 'object',
  properties: {
    metadata: { title: 'Metadata', $ref: 'https://headless.adobe.net/schemas/shared/metadata/versions/1.0.0' },
    data: {
      title: 'Data',
      type: 'object',
      required: ['headline'],
      properties: {
        headline: { type: 'string', title: 'Headline' },
        'hero-image': { $ref: 'https://headless.adobe.net/schemas/shared/image/versions/1.1.0', title: 'Hero' },
        body: { type: 'string', title: 'Body', 'x-semantic-type': 'rich-text' },
        opens: { type: 'string', title: 'Opens', format: 'date' },
      },
    },
  },
  required: ['metadata', 'data'],
  additionalProperties: false,
};

test('a document schema ({ metadata, data }) gives its data fields; a data schema is unchanged', () => {
  assert.deepEqual(Object.keys(dataSchema(DOCUMENT).properties), ['headline', 'hero-image', 'body', 'opens']);
  assert.equal(dataSchema(DOCUMENT).title, 'Note', 'the root title names the content type');
  const plain = { type: 'object', properties: { a: { type: 'string' } } };
  assert.equal(dataSchema(plain), plain);
});

test('a data that is a $ref into $defs is followed', () => {
  const doc = {
    ...DOCUMENT,
    properties: { ...DOCUMENT.properties, data: { title: 'Data', $ref: '#/$defs/Note' } },
    $defs: { Note: { type: 'object', required: ['a'], properties: { a: { type: 'string' } } } },
  };
  assert.deepEqual(Object.keys(dataSchema(doc).properties), ['a']);
  assert.deepEqual(dataSchema(doc).required, ['a']);
});

test('rich text and dates are edited in the rail, and never marked for in-place editing', () => {
  assert.equal(editKind('body', { type: 'string', 'x-semantic-type': 'rich-text' }), 'html');
  assert.equal(editKind('opens', { type: 'string', format: 'date' }), 'date');
  assert.equal(editKind('opens', { type: 'string', format: 'date', 'x-semantic-type': 'long-text' }), 'date', 'format beats x-semantic-type');
  assert.equal(editKind('status', { type: 'string', enum: ['a'], format: 'date' }), 'enum', 'enum beats format');
});

test('generates from a document schema, quoting field names that are not identifiers', () => {
  const source = generate({ note: DOCUMENT });
  assert.match(source, /export interface Note \{/);
  assert.match(source, /readonly headline: string;/);
  assert.match(source, /readonly "hero-image"\?: \{ readonly src: string; readonly alt\?: string \};/);
  assert.match(source, /"hero-image": \{ label: "Hero", kind: 'media', required: false \}/);
  assert.match(source, /body: \{ label: "Body", kind: 'html', required: false \}/);
  assert.match(source, /opens: \{ label: "Opens", kind: 'date', required: false \}/);
  assert.match(source, /title: "Note"/);
});
