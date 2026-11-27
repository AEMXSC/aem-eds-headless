import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  editKind, tsType, typeName, checkSchema, generate,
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
  assert.equal(tsType({ type: 'string', enum: ['standard', 'featured'] }), '"standard" | "featured"');
  assert.equal(tsType({ type: 'integer' }), 'number');
  assert.equal(tsType({ type: 'array', items: { type: 'string' } }), 'ReadonlyArray<string>');
  assert.equal(tsType({}), 'unknown');
  assert.equal(typeName('wknd-field-note'), 'WkndFieldNote');
});

test('bad schemas fail with a reason', () => {
  assert.throws(() => checkSchema('Bad Name', { type: 'object', properties: {} }), /lowercase words/);
  assert.throws(() => checkSchema('ok', { type: 'string' }), /object with "properties"/);
  assert.throws(() => checkSchema('ok', { type: 'object', properties: { 'not-ok': {} } }), /can't be a field name/);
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
