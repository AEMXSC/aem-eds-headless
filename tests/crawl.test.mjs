import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  findRecords, isNoindex, jsonLdTypes, visibleText,
} from '../scripts/lib/crawl.mjs';

test('visible text skips scripts and decodes entities', () => {
  const html = '<h1>Trail &amp; permit&#39;s</h1><script>var hidden = "Secret";</script><p>Fjord&nbsp;crossings</p>';
  assert.equal(visibleText(html), "trail & permit's fjord crossings");
});

test('noindex and JSON-LD types', () => {
  assert.equal(isNoindex('<meta name="robots" content="noindex, nofollow">'), true);
  assert.equal(isNoindex('<meta name="description" content="noindex in text">'), false);
  assert.deepEqual(jsonLdTypes('<script type="application/ld+json">{"@type":"TouristTrip"}</script><script type="application/ld+json">{</script>'), ['TouristTrip', '(invalid JSON)']);
});

test('a record is found only on indexable pages that show its text', () => {
  const pages = [
    { url: '/', html: '<h3>Walk the W Circuit</h3>' },
    { url: '/draft', html: '<meta name="robots" content="noindex"><h3>Paddle Lofoten</h3>' },
    { url: '/spa', html: '<div id="root"></div><script>render("Ride Tuscany")</script>' },
  ];
  const result = findRecords(pages, [
    { path: '/a', text: 'Walk the  W circuit' },
    { path: '/b', text: 'Paddle Lofoten' },
    { path: '/c', text: 'Ride Tuscany' },
  ]);
  assert.deepEqual(result.map((r) => r.foundOn), [['/'], [], []]);
});
