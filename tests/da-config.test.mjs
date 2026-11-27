import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  asMultiSheet, channelKey, channelRow, editorPathKey, editorPathRow, upsertRows,
} from '../scripts/lib/da-config.mjs';

const site = { org: 'o', site: 's', root: '/wknd-next' };

test('editor.path rows per folder', () => {
  assert.deepEqual(editorPathRow(site), { key: 'editor.path', value: '/o/s/wknd-next=https://da.live/app/aemsites/sc-editor/form#' });
  assert.match(editorPathRow(site, 'studio').value, /sc-studio\/studio#$/);
  assert.throws(() => editorPathRow(site, 'word'), /Unknown editor/);
});

test('adds a row and keeps every other sheet and row', () => {
  const raw = {
    ':names': ['data', 'library'],
    ':type': 'multi-sheet',
    data: { data: [{ key: 'editor.path', value: '/o/s/other=https://x#' }, { key: 'aem.repositoryId', value: 'r' }] },
    library: { data: [{ title: 'Tool' }] },
  };
  const { config, changes } = upsertRows(raw, 'data', [editorPathRow(site)], editorPathKey);
  assert.equal(changes.length, 1);
  assert.equal(changes[0].action, 'add');
  assert.equal(config.data.data.length, 3);
  assert.deepEqual(config.library, raw.library);
  assert.equal(raw.data.data.length, 2, 'the input is not changed');
});

test('updates the same folder, and a second run changes nothing', () => {
  const first = upsertRows({ data: [{ key: 'editor.path', value: '/o/s/wknd-next=https://old#' }] }, 'data', [editorPathRow(site)], editorPathKey);
  assert.equal(first.changes[0].action, 'update');
  assert.equal(first.config.data.data.length, 1);
  const again = upsertRows(first.config, 'data', [editorPathRow(site)], editorPathKey);
  assert.deepEqual(again.changes, []);
});

test('channels: https only, one row per origin', () => {
  assert.deepEqual(channelRow('https://my-app.vercel.app/some/page'), { title: 'WKND app', url: 'https://my-app.vercel.app/' });
  assert.throws(() => channelRow('http://localhost:3000'), /https/);
  const { config, changes } = upsertRows(null, 'channels', [channelRow('https://a.example/')], channelKey);
  assert.equal(changes[0].action, 'add');
  assert.deepEqual(config[':names'], ['channels']);
  assert.deepEqual(upsertRows(config, 'channels', [channelRow('https://a.example/x')], channelKey).changes, []);
});

test('an empty or single-sheet config becomes multi-sheet', () => {
  assert.deepEqual(asMultiSheet(null)[':names'], []);
  assert.deepEqual(asMultiSheet({ data: [{ key: 'a', value: 'b' }] }).data.data, [{ key: 'a', value: 'b' }]);
});
